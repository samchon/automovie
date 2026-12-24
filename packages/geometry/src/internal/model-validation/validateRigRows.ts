import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

/**
 * Check the arguments of a table: enough rows, each above the one before.
 *
 * @param key Name of the argument in a row.
 * @param least Fewest rows that state the table.
 */
export function validateRigRows(
  values: readonly number[],
  key: string,
  least: number,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (values.length < least)
    collector.push("range", path, `a table needs ${least} rows or more`, values.length);
  values.forEach((value: number, index: number): void => {
    if (index > 0 && !(value > values[index - 1]!))
      collector.push(
        "range",
        `${path}[${index}].${key}`,
        `rows must rise in "${key}", but ${value} follows ${values[index - 1]!}`,
        value,
      );
  });
}
