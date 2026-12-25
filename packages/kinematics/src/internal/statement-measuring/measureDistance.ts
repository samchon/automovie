import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";
import { compareFrames } from "./compareFrames";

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
    const sum = (of: (axis: number) => number): number => along.x * of(0) +
      along.y * of(1) +
      along.z * of(2);
    for (let column: number = 0; column < count; ++column)
      change[column] = sum((
      axis: number,
    ): number => seen.change[axis]![column]!);
    return {
      value: Float64Array.of(sum((axis: number): number => seen.value[axis]!)),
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
  for (let column: number = 0; column < count; ++column) {
    const parts = (row: number): number => b.columns[count * row +
      column]! -
      a.columns[count * row +
      column]!;
    change[column] = way.x * parts(0) + way.y * parts(1) + way.z * parts(2);
  }
  return { value: Float64Array.of(length), change: [change], drifts };
}

/** Metres below which two origins show no direction. */
const NO_DIRECTION: number = 1e-9;
