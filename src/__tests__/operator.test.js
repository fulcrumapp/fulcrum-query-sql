import { Form } from '@fulcrumapp/fulcrum-core';
import { availableOperatorsForColumn, OperatorType } from '../operator.js';

const operatorNames = (operators) => operators.map((operator) => operator.name);

describe('availableOperatorsForColumn', () => {
  it('returns an empty array for nullish columns', () => {
    expect(availableOperatorsForColumn(null)).toEqual([]);
    expect(availableOperatorsForColumn(undefined)).toEqual([]);
  });

  it('resolves system columns including empty geospatial lists', () => {
    expect(availableOperatorsForColumn({ id: '_geometry' })).toEqual([]);
    expect(operatorNames(availableOperatorsForColumn({ id: '_latitude' }))).toContain(OperatorType.GreaterThan.name);
    expect(operatorNames(availableOperatorsForColumn({ id: '_created_at' }))).toContain(OperatorType.DateToday.name);
    expect(availableOperatorsForColumn({ id: '_gps_device_capture' })).toEqual([
      OperatorType.Empty,
      OperatorType.NotEmpty,
    ]);
  });

  it('does not treat Object.prototype keys as system columns', () => {
    const operators = availableOperatorsForColumn({ id: 'toString' });

    expect(Array.isArray(operators)).toBe(true);
    expect(operatorNames(operators)).toContain(OperatorType.TextContain.name);
  });

  describe('element columns', () => {
    const form = new Form({
      elements: [
        { type: 'TextField', key: 'text', data_name: 'text' },
        { type: 'TextField', key: 'numeric', data_name: 'numeric', numeric: true },
        { type: 'CheckboxField', key: 'checkbox', data_name: 'checkbox' },
        { type: 'DynamicField', key: 'dynamic', data_name: 'dynamic' },
        { type: 'DateTimeField', key: 'date', data_name: 'date' },
        { type: 'ChoiceField', key: 'single_choice', data_name: 'single_choice', multiple: false, choices: [] },
        { type: 'ChoiceField', key: 'multi_choice', data_name: 'multi_choice', multiple: true, choices: [] },
        {
          type: 'YesNoField',
          key: 'yes_no',
          data_name: 'yes_no',
          positive: { label: 'Yes', value: 'yes' },
          negative: { label: 'No', value: 'no' },
          neutral: { label: 'N/A', value: 'na' },
        },
        { type: 'ClassificationField', key: 'classification', data_name: 'classification' },
        { type: 'RecordLinkField', key: 'record_link', data_name: 'record_link' },
        { type: 'PhotoField', key: 'photo', data_name: 'photo' },
        { type: 'VideoField', key: 'video', data_name: 'video' },
        { type: 'AudioField', key: 'audio', data_name: 'audio' },
        { type: 'SignatureField', key: 'signature', data_name: 'signature' },
        { type: 'AttachmentField', key: 'attachment', data_name: 'attachment' },
        { type: 'SketchField', key: 'sketch', data_name: 'sketch' },
        { type: 'CalculatedField', key: 'calc_number', data_name: 'calc_number', display: { style: 'number' } },
        { type: 'CalculatedField', key: 'calc_currency', data_name: 'calc_currency', display: { style: 'currency' } },
        { type: 'CalculatedField', key: 'calc_date', data_name: 'calc_date', display: { style: 'date' } },
        { type: 'CalculatedField', key: 'calc_text', data_name: 'calc_text', display: { style: 'text' } },
        { type: 'BarcodeField', key: 'barcode', data_name: 'barcode' },
      ],
    });

    const elementColumn = (key) => ({
      id: key,
      element: form.elements.find((element) => element.key === key),
    });

    it.each(['dynamic', 'multi_choice', 'classification', 'record_link'])(
      'returns array operators for %s elements',
      (key) => {
        expect(operatorNames(availableOperatorsForColumn(elementColumn(key)))).toEqual([
          OperatorType.ArrayAnyOf.name,
          OperatorType.ArrayAllOf.name,
          OperatorType.ArrayIsContainedIn.name,
          OperatorType.ArrayEqual.name,
          OperatorType.Empty.name,
          OperatorType.NotEmpty.name,
        ]);
      },
    );

    it.each(['numeric', 'calc_number', 'calc_currency'])(
      'returns numeric operators for %s elements',
      (key) => {
        const names = operatorNames(availableOperatorsForColumn(elementColumn(key)));

        expect(names).toContain(OperatorType.GreaterThan.name);
        expect(names).not.toContain(OperatorType.TextContain.name);
      },
    );

    it.each(['date', 'calc_date'])(
      'returns date operators for %s elements',
      (key) => {
        const names = operatorNames(availableOperatorsForColumn(elementColumn(key)));

        expect(names).toContain(OperatorType.DateEqual.name);
        expect(names).toContain(OperatorType.DateToday.name);
      },
    );

    it('returns boolean operators for checkbox elements', () => {
      expect(operatorNames(availableOperatorsForColumn(elementColumn('checkbox')))).toEqual([
        OperatorType.Equal.name,
        OperatorType.NotEqual.name,
        OperatorType.Empty.name,
        OperatorType.NotEmpty.name,
        OperatorType.In.name,
        OperatorType.NotIn.name,
      ]);
    });

    it.each(['photo', 'video', 'audio', 'signature', 'attachment', 'sketch'])(
      'returns media operators for %s elements',
      (key) => {
        expect(availableOperatorsForColumn(elementColumn(key))).toEqual([
          OperatorType.Empty,
          OperatorType.NotEmpty,
        ]);
      },
    );

    it.each(['text', 'single_choice', 'yes_no', 'calc_text', 'barcode'])(
      'returns textual operators for %s elements',
      (key) => {
        const names = operatorNames(availableOperatorsForColumn(elementColumn(key)));

        expect(names).toContain(OperatorType.TextContain.name);
        expect(names).not.toContain(OperatorType.ArrayAnyOf.name);
      },
    );

    it('supports duck-typed element columns and returns a fresh array copy', () => {
      const first = availableOperatorsForColumn({ id: 'linked', element: { isRecordLinkElement: true } });
      first.push({ name: 'custom', label: 'Custom' });

      const second = availableOperatorsForColumn({ id: 'linked', element: { isRecordLinkElement: true } });

      expect(operatorNames(second)).toEqual([
        OperatorType.ArrayAnyOf.name,
        OperatorType.ArrayAllOf.name,
        OperatorType.ArrayIsContainedIn.name,
        OperatorType.ArrayEqual.name,
        OperatorType.Empty.name,
        OperatorType.NotEmpty.name,
      ]);
      expect(operatorNames(availableOperatorsForColumn({ id: 'status', element: { isStatusElement: true } })))
        .toContain(OperatorType.TextContain.name);
    });
  });

  describe('SQL columns', () => {
    it('resolves numeric, array, date, and fallback textual operators', () => {
      expect(operatorNames(availableOperatorsForColumn({ id: 'n', isSQL: true, isNumber: true })))
        .toContain(OperatorType.GreaterThan.name);
      expect(operatorNames(availableOperatorsForColumn({ id: 'a', isSQL: true, isArray: true })))
        .toContain(OperatorType.ArrayAnyOf.name);
      expect(operatorNames(availableOperatorsForColumn({ id: 'd', isSQL: true, isDate: true })))
        .toContain(OperatorType.DateEqual.name);
      expect(operatorNames(availableOperatorsForColumn({ id: 't', isSQL: true })))
        .toContain(OperatorType.TextContain.name);
    });
  });
});
