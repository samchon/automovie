import type { IRoundWall } from "./IRoundWall";

/** The radii at one height, straight between rows that rise, and those of an end beyond it. */
export function roundRadiiAt(
  rows: readonly IRoundWall.IRow[],
  height: number,
): IRoundWall.Radii {
  const above: number = rows.findIndex(({ y }) => y >= height);
  const to: IRoundWall.IRow = rows.at(above)!;
  const from: IRoundWall.IRow = rows[Math.max(
    0,
    (above < 0 ? rows.length : above) - 1,
  )]!;
  const share: number = to.y > from.y
    ? Math.min(1, Math.max(0, (height - from.y) / (to.y - from.y)))
    : 1;
  return {
    x: from.x + (to.x - from.x) * share,
    z: from.z + (to.z - from.z) * share,
  };
}
