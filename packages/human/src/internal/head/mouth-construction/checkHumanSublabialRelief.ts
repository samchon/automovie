import type { IAutoMovieLoftRelief } from "@automovie/interface";

/**
 * Check an explicitly symmetric relief and its declared sublabial row
 * interval. The profile there must stay within 45 degrees of its axis.
 */
export function checkHumanSublabialRelief(
  relief: Pick<IAutoMovieLoftRelief, "rows" | "columns" | "stations" | "heights">,
  first: number,
  last: number,
): void {
  const { rows, columns, heights, stations } = relief;
  const step: number = (stations.end - stations.start) / (rows - 1);
  if (!(Number.isFinite(step) && step > 0 && first >= 0 && first < last &&
        last < rows && columns % 2 === 1 && heights.length === rows * columns))
    throw new Error("Invalid sublabial relief chart");
  const mid: number = (columns - 1) / 2;
  for (let r: number = 0; r < rows; ++r) {
    const start: number = r * columns;
    for (let c: number = 0; c <= mid; ++c)
      if (heights[start + c]! - heights[start + columns - 1 - c]! !== 0)
        throw new Error(`Mouth relief asymmetry at row ${r}, column ${c}`);
    if (r >= first && r < last) {
      const slope: number =
        Math.abs(heights[start + columns + mid]! - heights[start + mid]!) /
          step;
      if (!(slope <=
        1))
        throw new Error(`Sublabial slope ${slope} at row ${r}`);
    }
  }
}
