import { STORED } from "./STORED";

export function mirrored(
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
  return Object.defineProperty(out, STORED, { value: half.length });
}
