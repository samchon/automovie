import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { compareFrames } from "./compareFrames";
import { relativeColumns } from "./relativeColumns";

/**
 * The distance between two origins, metres, or how far the second one lies along a
 * direction that the first frame states.
 *
 * Where both origins are one, the distance grows whatever way they part. The `+X` of the
 * first frame stands for all of these ways.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2](https://www.cds.caltech.edu/~murray/mlswiki/): Euclidean separation and directional projection Jacobians on `SE(3)`.
 */
export function measureDistance(
  a: IMovedFrame,
  b: IMovedFrame,
  along: IAutoMovieVector3 | null,
): IComparison {
  const count: number = a.columns.length / 6;
  const drifts: boolean = a.drifts && b.drifts;
  const change: Float64Array = new Float64Array(count);
  if (along !== null) {
    const seen: IComparison = compareFrames(a, b, null);
    const ax: number = along.x;
    const ay: number = along.y;
    const az: number = along.z;
    const c0: Float64Array = seen.change[0]!;
    const c1: Float64Array = seen.change[1]!;
    const c2: Float64Array = seen.change[2]!;
    for (let column: number = 0; column < count; ++column)
      change[column] = ax * c0[column]! + ay * c1[column]! + az * c2[column]!;
    return {
      value: Float64Array.of(
        ax * seen.value[0]! + ay * seen.value[1]! + az * seen.value[2]!,
      ),
      change: [change],
      drifts,
    };
  }
  const apart: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    b.at.position,
    a.at.position,
  );
  const length: number = AutoMovieGeometryVector3.length(apart);
  const way: IAutoMovieVector3 = length < NO_DIRECTION
    ? AutoMovieGeometryQuaternion.rotateVector(a.at.rotation, {
        x: 1,
        y: 0,
        z: 0,
      })
    : AutoMovieGeometryVector3.scale(apart, 1 / length);
  const wx: number = way.x;
  const wy: number = way.y;
  const wz: number = way.z;
  const path = length < NO_DIRECTION ? null : relativeColumns(a, b);
  const aCols: Float64Array = path?.a ?? a.columns;
  const bCols: Float64Array = path?.b ?? b.columns;
  const r1: number = count;
  const r2: number = 2 * count;
  for (let i: number = 0; i < (path?.indices.length ?? count); ++i) {
    const column: number = path === null ? i : path.indices[i]!;
    const dx: number = bCols[column]! - aCols[column]!;
    const dy: number = bCols[r1 + column]! - aCols[r1 + column]!;
    const dz: number = bCols[r2 + column]! - aCols[r2 + column]!;
    if (dx !== 0 || dy !== 0 || dz !== 0)
      change[column] = wx * dx + wy * dy + wz * dz;
  }
  return { value: Float64Array.of(length), change: [change], drifts };
}

/** Metres below which two origins show no direction. */
const NO_DIRECTION: number = 1e-9;
