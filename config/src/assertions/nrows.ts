import { nclose } from "./nclose.ts";

/**
 * Compare rows of numbers element by element with one absolute tolerance. Rows
 * and their lengths must match, so a missing or extra sample fails.
 */
export function nrows(
  actual: readonly (readonly number[])[],
  expected: readonly (readonly number[])[],
  eps: number,
): boolean {
  return (
    Number.isFinite(eps) && eps >= 0 &&
    actual.length === expected.length &&
    actual.every(
      (row: readonly number[], k: number): boolean =>
        row.length === expected[k]!.length &&
        row.every((value: number, j: number): boolean =>
          nclose(value, expected[k]![j]!, eps),
        ),
    )
  );
}
