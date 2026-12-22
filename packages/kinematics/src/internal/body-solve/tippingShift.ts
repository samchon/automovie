import { AutoMovieGeometryGravity as Gravity, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IBodyLoad } from "./IBodyLoad";

/**
 * How far level forces move the point over which a body balances.
 *
 * About the ground, a force `F` at a height `h` turns the body as its weight `W`
 * would at a distance `F h / W`. The body therefore stands under the forces where
 * it would stand without them if its mass centre lay that far along them.
 *
 * @param floor The height at which the ground bears the body.
 * @param mass Kilograms that the ground bears.
 */
export function tippingShift(
  forces: readonly Pick<IBodyLoad.IPush, "newtons" | "point">[], floor: number, mass: number,
): Vector {
  return forces.reduce((sum, { newtons, point }) =>
    V.addScaled(sum, V.horizontal(newtons), (point.y - floor) / (mass * Gravity.STANDARD)), { x: 0, y: 0, z: 0 });
}
