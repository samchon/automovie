import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMovedFrame } from "./IMovedFrame";
import { relativeColumns } from "./relativeColumns";

/**
 * Visit each nonzero relative motion in the first frame, in metres and radians.
 * Remove its rotation about the first origin before projecting into local axes.
 * Return the column selection, including the drift when it can contribute.
 */
export function relativeTwists(
  a: IMovedFrame,
  b: IMovedFrame,
  back: Float64Array,
  { x, y, z }: IAutoMovieVector3,
  visit: (
    column: number, vx: number, vy: number, vz: number,
    wx: number, wy: number, wz: number,
  ) => void,
): readonly number[] | undefined {
  const { turnVector } = AutoMovieGeometryRotationVectorOperations;
  const path = relativeColumns(a, b);
  const left = path?.a ?? a.columns;
  const right = path?.b ?? b.columns;
  const n = left.length / 6;
  const seen = new Float64Array(6);
  for (let i = 0; i < (path?.indices.length ?? n); ++i) {
    const c = path === null ? i : path.indices[i]!;
    const ax = left[3 * n + c]!;
    const ay = left[4 * n + c]!;
    const az = left[5 * n + c]!;
    const vx = right[c]! - left[c]! - (ay * z - az * y);
    const vy = right[n + c]! - left[n + c]! - (az * x - ax * z);
    const vz = right[2 * n + c]! - left[2 * n + c]! - (ax * y - ay * x);
    const wx = right[3 * n + c]! - ax;
    const wy = right[4 * n + c]! - ay;
    const wz = right[5 * n + c]! - az;
    const moves = vx !== 0 || vy !== 0 || vz !== 0;
    const turns = wx !== 0 || wy !== 0 || wz !== 0;
    if (!moves && !turns) continue;
    if (moves) turnVector(back, 0, vx, vy, vz, seen, 0);
    if (turns) turnVector(back, 0, wx, wy, wz, seen, 3);
    visit(c, moves ? seen[0]! : 0, moves ? seen[1]! : 0, moves ? seen[2]! : 0,
      turns ? seen[3]! : 0, turns ? seen[4]! : 0, turns ? seen[5]! : 0);
  }
  return path?.indices;
}
