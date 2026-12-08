import { HUMAN_CONIC_RELIEF_STORED } from "./HUMAN_CONIC_RELIEF_STORED";

/**
 * The full heights of a net that is its own mirror image, from its stored half.
 *
 * @param rows The net's rows.
 * @param columns The net's columns, odd: the middle column is its own image and is stored once.
 * @param half Columns 0 to `(columns - 1) / 2` of every row, row by row.
 * @returns `rows * columns` heights, row by row: each row's stored columns, then the columns before the middle in reverse.
 */
export function humanConicReliefMirrored(
  rows: number,
  columns: number,
  half: readonly number[],
): number[] {
  if (columns % 2 !== 1)
    throw new Error(
      "mirrored: a net of " +
        rows +
        " by " +
        columns +
        " has no middle column to reflect about",
    );
  const kept: number = (columns + 1) / 2;
  if (half.length !== rows * kept)
    throw new Error(
      "mirrored: " +
        half.length +
        " heights given for " +
        rows +
        " rows of " +
        kept +
        " stored columns",
    );
  const out: number[] = new Array<number>(rows * columns);
  for (let a: number = 0; a < rows; ++a)
    for (let b: number = 0; b < columns; ++b)
      out[a * columns + b] = half[a * kept + Math.min(b, columns - 1 - b)]!;
  return Object.defineProperty(out, HUMAN_CONIC_RELIEF_STORED, {
    value: half.length,
  });
}
