import type { IAutoMovieVector2 } from "@automovie/interface";

import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { planarSideOf } from "../planar-outline/planarSideOf";

/** Compare the point-to-segment distance without rounding a witness back to world coordinates. */
export function withinFootprintRim(
  a: IAutoMovieVector2, b: IAutoMovieVector2, x: number, y: number, rim: number,
): boolean {
  // Only a difference rounded to the threshold can leave its side uncertain.
  if (a.x === b.x && y >= Math.min(a.y, b.y) && y <= Math.max(a.y, b.y)) {
    const dx: number = Math.abs(x - a.x);
    if (dx !== rim || dx === 0) return dx <= rim;
  }
  if (a.y === b.y && x >= Math.min(a.x, b.x) && x <= Math.max(a.x, b.x)) {
    const dy: number = Math.abs(y - a.y);
    if (dy !== rim || dy === 0) return dy <= rim;
  }
  // The planar side band contains the Euclidean strip of radius rim.
  if (planarSideOf(a.x, a.y, b.x, b.y, x, y, rim) !== 0) return false;
  // Every share names a point of the edge, so only the way to that point rounds.
  // A probe on the edge then needs no integers. A share that is not a number falls through.
  const ux: number = b.x - a.x;
  const uy: number = b.y - a.y;
  const vx: number = x - a.x;
  const vy: number = y - a.y;
  const share: number = Math.min(1, Math.max(0, (vx * ux + vy * uy) / (ux * ux + uy * uy)));
  const away: number = Math.abs(vx - share * ux) + Math.abs(vy - share * uy);
  const error: number = 16 * (
    Number.EPSILON * (Math.abs(ux) + Math.abs(uy) + Math.abs(vx) + Math.abs(vy)) + Number.MIN_VALUE
  );
  if (away + error <= rim) return true;
  const grid: bigint[] = finiteBinary64Grid([a.x, a.y, b.x, b.y, x, y, rim]);
  const dx: bigint = grid[2]! - grid[0]!;
  const dy: bigint = grid[3]! - grid[1]!;
  const px: bigint = grid[4]! - grid[0]!;
  const py: bigint = grid[5]! - grid[1]!;
  const along: bigint = px * dx + py * dy;
  const squared: bigint = grid[6]! * grid[6]!;
  if (along <= 0n) return px * px + py * py <= squared;
  const span: bigint = dx * dx + dy * dy;
  if (along >= span) {
    const qx: bigint = px - dx;
    const qy: bigint = py - dy;
    return qx * qx + qy * qy <= squared;
  }
  const cross: bigint = px * dy - py * dx;
  return cross * cross <= squared * span;
}
