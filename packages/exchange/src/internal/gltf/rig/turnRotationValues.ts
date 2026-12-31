import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Multiplies every quaternion of a rotation track by constants on both sides.
 *
 * The product is linear in each stored quaternion, so cubic-spline tangents
 * transform like the keys. Constant unit factors also leave slerp unchanged
 * between transformed keys.
 */
export function turnRotationValues(
  values: readonly number[],
  left: IAutoMovieQuaternion,
  right: IAutoMovieQuaternion,
): number[] {
  const isHalfTurnYLeft: boolean =
    left.x === 0 &&
    left.y === 1 &&
    left.z === 0 &&
    left.w === 0 &&
    right.x === 0 &&
    right.y === 0 &&
    right.z === 0 &&
    right.w === 1;
  if (isHalfTurnYLeft) {
    const turned: number[] = new Array<number>(values.length);
    for (let at: number = 0; at < values.length; at += 4) {
      turned[at] = 0 + values[at + 2]!;
      turned[at + 1] = 0 + values[at + 3]!;
      turned[at + 2] = 0 - values[at]!;
      turned[at + 3] = 0 - values[at + 1]!;
    }
    return turned;
  }
  const turned: number[] = [];
  for (let at: number = 0; at < values.length; at += 4) {
    const { x, y, z, w }: IAutoMovieQuaternion =
      AutoMovieGeometryQuaternion.multiply(
        AutoMovieGeometryQuaternion.multiply(left, {
          x: values[at]!,
          y: values[at + 1]!,
          z: values[at + 2]!,
          w: values[at + 3]!,
        }),
        right,
      );
    turned.push(x, y, z, w);
  }
  return turned;
}
