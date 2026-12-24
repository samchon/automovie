import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

/**
 * Bound what a table reads while its argument lies in a range.
 *
 * The bounds are those of all rows, so they may be wider than what the range reaches and
 * never narrower. Rows that repeat add their gain once for each round between both ends.
 */
export function spanRows(
  { rows, repeats }: IAutoMovieResolvedRig.IRows,
  { least, most }: IAutoMovieRigRange,
): IAutoMovieRigRange {
  const values: Float64Array = rows.filter(
    (_, index: number): boolean => index % 2 === 1,
  );
  const [low, high] = [Math.min(...values), Math.max(...values)];
  const gain: number = values[values.length - 1]! - values[0]!;
  if (repeats === false || gain === 0) return { least: low, most: high };
  const round: number = rows[rows.length - 2]! - rows[0]!;
  const gained: readonly number[] = [least, most].map(
    (end: number): number => gain * Math.floor((end - rows[0]!) / round),
  );
  return {
    least: low + Math.min(...gained),
    most: high + Math.max(...gained),
  };
}
