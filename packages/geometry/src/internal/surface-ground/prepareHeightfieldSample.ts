import type { IAutoMovieHeightRule } from "@automovie/interface";

/**
 * Prepare the stored samples, read with indices clamped into the declared grid.
 *
 * A record whose `samples` is shorter than `columns * rows` is refused by
 * validation; reading it here answers zero rather than `NaN`, so a placement
 * built on a malformed field is wrong in a way a reader can see instead of
 * poisoning every arithmetic downstream of it.
 */
export function prepareHeightfieldSample(
  rule: IAutoMovieHeightRule.IHeightfield,
): (column: number, row: number) => number {
  const { columns, rows, samples } = rule;
  return (column: number, row: number): number =>
    samples[
      Math.min(Math.max(row, 0), rows - 1) * columns +
        Math.min(Math.max(column, 0), columns - 1)
    ] ?? 0;
}
