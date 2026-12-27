import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";

import type { IAskedRange } from "./IAskedRange";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { chooseTurn } from "./chooseTurn";
import { relativeColumns } from "./relativeColumns";

const DEGREE: number = 180 / Math.PI;

/**
 * See the frame `b` from the frame `a`: its place in metres, then its turn as one rotation
 * vector in degrees, both in the axes of `a`.
 *
 * With places `p`, attitudes `R` and the columns `v` and `w` of both, the place is
 * `Ra^T (pb - pa)` and changes by `Ra^T (vb - va - wa x (pb - pa))`. The turn is the
 * rotation vector `r` of `Ra^T Rb` and changes by `J^-1(r) Ra^T (wb - wa)`.
 *
 * @reference [mink](https://github.com/kevinzakka/mink): six-row relative frame residual with inverse left Jacobian.
 *
 * @param asked What is asked of the three components of the turn, degrees, or `null`.
 */
export function compareFrames(
  a: IMovedFrame,
  b: IMovedFrame,
  asked: readonly (IAskedRange | null)[] | null,
): IComparison {
  const { turnVector, multiplyTurns, inverseLeftJacobian } = AutoMovieGeometryRotationVectorOperations;
  const count: number = a.columns.length / 6;
  const { x, y, z, w } = a.at.rotation;
  const back: Float64Array = Float64Array.of(-x, -y, -z, w);
  const px: number = b.at.position.x - a.at.position.x;
  const py: number = b.at.position.y - a.at.position.y;
  const pz: number = b.at.position.z - a.at.position.z;
  const value: Float64Array = new Float64Array(6);
  turnVector(back, 0, px, py, pz, value, 0);

  const other = b.at.rotation;
  const turn: Float64Array = new Float64Array(4);
  multiplyTurns(back, 0, [other.x, other.y, other.z, other.w], 0, turn, 0);
  const vector: Float64Array = chooseTurn(turn, asked);
  value[3] = vector[0]! * DEGREE;
  value[4] = vector[1]! * DEGREE;
  value[5] = vector[2]! * DEGREE;
  const rate: Float64Array = new Float64Array(9);
  inverseLeftJacobian(vector[0]!, vector[1]!, vector[2]!, rate, 0);

  const c0: Float64Array = new Float64Array(count);
  const c1: Float64Array = new Float64Array(count);
  const c2: Float64Array = new Float64Array(count);
  const c3: Float64Array = new Float64Array(count);
  const c4: Float64Array = new Float64Array(count);
  const c5: Float64Array = new Float64Array(count);
  const path = relativeColumns(a, b);
  const aCols: Float64Array = path?.a ?? a.columns;
  const bCols: Float64Array = path?.b ?? b.columns;
  const r1: number = count;
  const r2: number = 2 * count;
  const r3: number = 3 * count;
  const r4: number = 4 * count;
  const r5: number = 5 * count;
  const m00: number = rate[0]!;
  const m01: number = rate[1]!;
  const m02: number = rate[2]!;
  const m10: number = rate[3]!;
  const m11: number = rate[4]!;
  const m12: number = rate[5]!;
  const m20: number = rate[6]!;
  const m21: number = rate[7]!;
  const m22: number = rate[8]!;
  const seen: Float64Array = new Float64Array(3);
  for (let i: number = 0; i < (path?.indices.length ?? count); ++i) {
    const column: number = path === null ? i : path.indices[i]!;
    const wx: number = aCols[r3 + column]!;
    const wy: number = aCols[r4 + column]!;
    const wz: number = aCols[r5 + column]!;
    const vx: number = bCols[column]! - aCols[column]! - (wy * pz - wz * py);
    const vy: number = bCols[r1 +
      column]! -
      aCols[r1 +
      column]! -
      (wz * px -
      wx * pz);
    const vz: number = bCols[r2 +
      column]! -
      aCols[r2 +
      column]! -
      (wx * py -
      wy * px);
    if (vx !== 0 || vy !== 0 || vz !== 0) {
      turnVector(back, 0, vx, vy, vz, seen, 0);
      c0[column] = seen[0]!;
      c1[column] = seen[1]!;
      c2[column] = seen[2]!;
    }
    const dx: number = bCols[r3 + column]! - wx;
    const dy: number = bCols[r4 + column]! - wy;
    const dz: number = bCols[r5 + column]! - wz;
    if (dx !== 0 || dy !== 0 || dz !== 0) {
      turnVector(back, 0, dx, dy, dz, seen, 0);
      const sx: number = seen[0]!;
      const sy: number = seen[1]!;
      const sz: number = seen[2]!;
      c3[column] = DEGREE * (m00 * sx + m01 * sy + m02 * sz);
      c4[column] = DEGREE * (m10 * sx + m11 * sy + m12 * sz);
      c5[column] = DEGREE * (m20 * sx + m21 * sy + m22 * sz);
    }
  }
  return {
    value,
    change: [c0, c1, c2, c3, c4, c5],
    drifts: a.drifts && b.drifts,
    ...(path === null ? {} : { active: path.indices }),
  };
}
