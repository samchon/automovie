import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICurveKnot } from "./ICurveKnot";
import type { IPlaceState } from "./IPlaceState";

/**
 * Write a place or an attitude that is stated in a moving frame in the axes in which the
 * frame itself is given.
 *
 * The length of the four numbers of an attitude stays as it is.
 */
export function carryKnot(
  kind: IAutoMovieStagedCurve["kind"],
  { at, velocity }: IPlaceState,
  { second, value, rate }: ICurveKnot,
): ICurveKnot {
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const { multiply, rotateVector } = AutoMovieGeometryQuaternion;
  const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({
    x: x!,
    y: y!,
    z: z!,
  });
  const spin: IAutoMovieVector3 = scale(
    velocity.angular,
    AutoMovieGeometryMath.radians(1),
  );
  if (kind === "place") {
    const away: IAutoMovieVector3 = rotateVector(at.rotation, vector(value));
    const there: IAutoMovieVector3 = add(at.position, away);
    const moves: IAutoMovieVector3 = add(
      add(velocity.linear, cross(spin, away)),
      rotateVector(at.rotation, vector(rate)),
    );
    return {
      second,
      value: [there.x, there.y, there.z],
      rate: [moves.x, moves.y, moves.z],
    };
  }
  const four = (numbers: readonly number[]): IAutoMovieQuaternion => ({
    ...vector(numbers),
    w: numbers[3]!,
  });
  const turned: IAutoMovieQuaternion = multiply(at.rotation, four(value));
  const carried: IAutoMovieQuaternion = multiply(
    { ...scale(spin, 1 / 2), w: 0 },
    turned,
  );
  const own: IAutoMovieQuaternion = multiply(at.rotation, four(rate));
  return {
    second,
    value: [turned.x, turned.y, turned.z, turned.w],
    rate: [
      carried.x + own.x,
      carried.y + own.y,
      carried.z + own.z,
      carried.w + own.w,
    ],
  };
}
