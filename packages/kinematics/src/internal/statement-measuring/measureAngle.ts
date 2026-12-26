import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IMeasureReader } from "../motion-measuring/IMeasureReader";
import type { IComparison } from "./IComparison";
import type { IMovedFrame } from "./IMovedFrame";

const DEGREE: number = 180 / Math.PI;

/**
 * The angle between an axis of one frame and an axis of another one, degrees.
 *
 * Without `about` it is `atan2(|X x Y|, X . Y)` and turns by `u . (wb - wa)` with `u` along
 * `X x Y`. About an axis `N` it is the signed angle of what both have square to `N`. The
 * second axis then turns about `N` by `(N L^2 - Y' (N . Y)) / L^2 . (wb - wa)`, where `Y'`
 * is its part square to `N` and `L` the length of that.
 *
 * @returns `null` when an axis lies along `about`, because the angle has no value there.
 *
 * @reference [R. M. Murray, Z. Li and S. S. Sastry, A Mathematical Introduction to Robotic Manipulation (CRC Press, 1994), Ch. 2](https://www.cds.caltech.edu/~murray/mlswiki/): two-axis angle `atan2(|X x Y|, X . Y)`, signed dihedral angle about an axis `N`, and angular-velocity Jacobian.
 */
export function measureAngle(
  a: IMovedFrame,
  b: IMovedFrame,
  { axisA, axisB, about }: Extract<IMeasureReader, { readonly type: "angle" }>,
): IComparison | null {
  const { cross, dot, length, scale, subtract } = AutoMovieGeometryVector3;
  const { rotateVector } = AutoMovieGeometryQuaternion;
  const first: IAutoMovieVector3 = rotateVector(a.at.rotation, axisA);
  const second: IAutoMovieVector3 = rotateVector(b.at.rotation, axisB);
  const square: IAutoMovieVector3 = cross(first, second);

  let value: number;
  let way: IAutoMovieVector3;
  if (about === null) {
    const sine: number = length(square);
    value = AutoMovieGeometryMath.atan2(sine, dot(first, second));
    // Two axes along one line open about any axis square to it.
    way = sine < NO_DIRECTION ? squareTo(first) : scale(square, 1 / sine);
  } else {
    const axis: IAutoMovieVector3 = rotateVector(a.at.rotation, about);
    const along: number = dot(axis, second);
    const part: IAutoMovieVector3 = subtract(second, scale(axis, along));
    const size: number = length(part);
    if (size < NO_ANGLE || length(cross(axis, first)) < NO_ANGLE) return null;
    value =
      AutoMovieGeometryMath.atan2(dot(axis, square), dot(first, second) - dot(axis, first) * along);
    way = subtract(axis, scale(part, along / (size * size)));
  }

  const count: number = a.columns.length / 6;
  const change: Float64Array = new Float64Array(count);
  const wx: number = way.x;
  const wy: number = way.y;
  const wz: number = way.z;
  const aCols: Float64Array = a.columns;
  const bCols: Float64Array = b.columns;
  const r3: number = 3 * count;
  const r4: number = 4 * count;
  const r5: number = 5 * count;
  for (let column: number = 0; column < count; ++column) {
    const sx: number = bCols[r3 + column]! - aCols[r3 + column]!;
    const sy: number = bCols[r4 + column]! - aCols[r4 + column]!;
    const sz: number = bCols[r5 + column]! - aCols[r5 + column]!;
    if (sx !== 0 || sy !== 0 || sz !== 0)
      change[column] = DEGREE * (wx * sx + wy * sy + wz * sz);
  }
  return {
    value: Float64Array.of(value * DEGREE),
    change: [change],
    drifts: a.drifts && b.drifts,
  };
}

/** Length below which a direction is none, of unit axes. */
const NO_DIRECTION: number = 1e-9;

/** Length of an axis square to the axis of a signed angle below which it shows no angle about it. */
const NO_ANGLE: number = 1e-6;

/** The unit vector square to a direction and to the axis of the world that is farthest from it. */
function squareTo(direction: IAutoMovieVector3): IAutoMovieVector3 {
  const { x, y, z } = direction;
  const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
  const axis: IAutoMovieVector3 = ax <= ay && ax <= az
    ? { x: 1, y: 0, z: 0 }
    : ay <= az
      ? { x: 0, y: 1, z: 0 }
      : { x: 0, y: 0, z: 1 };
  return AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross(direction, axis),
  );
}
