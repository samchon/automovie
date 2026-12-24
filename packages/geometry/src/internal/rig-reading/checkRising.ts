import type { IReadingReport } from "./IReadingReport";
import type { ReadingPath } from "./ReadingPath";
import { addFinding } from "./addFinding";

/**
 * Test whether a table has enough rows and rises strictly in its argument.
 *
 * @param segments Path of the table.
 * @param field Name of the argument in a row.
 */
export function checkRising(
  report: IReadingReport,
  segments: ReadingPath,
  field: string,
  values: readonly number[],
  count: number,
): boolean {
  if (values.length < count) {
    addFinding(report, {
      kind: "range",
      segments,
      value: values.length,
      expected: `At least ${count} rows`,
      reason: `The table has ${values.length} rows.`,
      fix: "State the missing rows.",
      feasible: {
        kind: "range",
        minimum: count,
        maximum: null,
        unit: "",
        whole: true,
      },
    });
    return false;
  }
  const at: number = values.findIndex(
    (value: number, index: number): boolean => index > 0 && value <= values[index - 1]!,
  );
  if (at < 0) return true;
  addFinding(report, {
    kind: "range",
    segments: [...segments, at, field],
    value: values[at]!,
    expected: `A value above ${values[at - 1]!}, that of the row before`,
    reason: `The rows do not rise in ${field}.`,
    fix: "List the rows in rising order, each value once.",
    feasible: {
      kind: "range",
      minimum: values[at - 1]!,
      maximum: null,
      unit: "",
      open: "minimum",
    },
  });
  return false;
}
