import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Turn a way or a speed of the round side over the flat one into `x` and `z` of their relation.
 *
 * These are the axes of the flat side, after half a turn about `x` where the flat side is
 * the second one. A round first side turns, so its own axes tell no direction of the plane.
 * Only the axis about which it says that it rolls does, and then `x` runs along that.
 *
 * @param passed `x` and `z` in the axes of the flat side, whose normal is `+Y`.
 * @param rolls That axis in the same axes, or `null` where the round side states none.
 * @param first Whether the round side is the first one of the relation.
 */
export function directSlip(
  [px, pz]: readonly [x: number, z: number],
  rolls: IAutoMovieVector3 | null,
  first: boolean,
): readonly [x: number, z: number] {
  if (!first) return [px, pz];
  const [ax, az]: readonly [number, number] = rolls === null
    ? [1, 0]
    : [rolls.x, rolls.z];
  const length: number = Math.sqrt(ax * ax + az * az);
  const [ux, uz]: readonly [number, number] = length <= UPRIGHT
    ? [1, 0]
    : [ax / length, az / length];
  return [-(px * ux + pz * uz), pz * ux - px * uz];
}

/** Length of an axis along a plane below which it stands upright on the plane. */
const UPRIGHT: number = 1e-12;
