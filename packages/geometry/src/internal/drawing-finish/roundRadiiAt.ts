import type { IRoundWall } from "./IRoundWall";

/** The radii at one height, straight between rows from the lowest up, and those of an end beyond it. */
export function roundRadiiAt(
  rows: readonly IRoundWall.IRow[],
  height: number,
): IRoundWall.Radii {
  // The first row at the height or above it, also where several rows share one height.
  let above: number = 0;
  let end: number = rows.length;
  while (above < end) {
    const middle: number = (above + end) >>> 1;
    if (rows[middle]!.y < height) above = middle + 1;
    else end = middle;
  }
  const to: IRoundWall.IRow = rows[Math.min(above, rows.length - 1)]!;
  const from: IRoundWall.IRow = rows[Math.max(0, above - 1)]!;
  const share: number = to.y > from.y
    ? Math.min(1, Math.max(0, (height - from.y) / (to.y - from.y)))
    : 1;
  return {
    x: from.x + (to.x - from.x) * share,
    z: from.z + (to.z - from.z) * share,
  };
}
