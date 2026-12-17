import type {
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRelativeMotionResult } from "./IRelativeMotionResult";
import { PROJECTILE_SHAPE_DEPARTURE_AXES } from "./PROJECTILE_SHAPE_DEPARTURE_AXES";
import { lowerProjectileShapeDeparture } from "./lowerProjectileShapeDeparture";
import { sqrtProjectileShapeDepartureUpper } from "./sqrtProjectileShapeDepartureUpper";
import { upperProjectileShapeDeparture } from "./upperProjectileShapeDeparture";

/**
 * Prepare the enclosure of a launch's relative vectors and their cross
 * projection, read at a second of the launch clock.
 */
export function prepareRelativeMotion(
  projectile: IAutoMovieProjectile,
): (
  start: number,
  anchor: IAutoMovieVector3,
  reference: IAutoMovieVector3,
) => IRelativeMotionResult {
  return (
    start: number,
    anchor: IAutoMovieVector3,
    reference: IAutoMovieVector3,
  ): IRelativeMotionResult => {
    let speed2: number = 0;
    let offset2: number = 0;
    let projection: number = 0;
    const timeSquared: number = start * start;
    const halfLow: number = Math.max(
      0,
      lowerProjectileShapeDeparture(
        lowerProjectileShapeDeparture(timeSquared) / 2,
      ),
    );
    const halfHigh: number = upperProjectileShapeDeparture(
      upperProjectileShapeDeparture(timeSquared) / 2,
    );
    for (const axis of PROJECTILE_SHAPE_DEPARTURE_AXES) {
      const gravity: number = projectile.gravity[axis];
      const initial: number = projectile.velocity[axis];
      const origin: number = projectile.origin[axis];
      const gain: number = gravity * start;
      const vLow: number = lowerProjectileShapeDeparture(
        lowerProjectileShapeDeparture(initial + lowerProjectileShapeDeparture(gain)) - reference[axis],
      );
      const vHigh: number = upperProjectileShapeDeparture(
        upperProjectileShapeDeparture(initial + upperProjectileShapeDeparture(gain)) - reference[axis],
      );
      const drift: number = initial * start;
      const near: number = Math.min(gravity * halfLow, gravity * halfHigh);
      const far: number = Math.max(gravity * halfLow, gravity * halfHigh);
      const uLow: number = lowerProjectileShapeDeparture(
        lowerProjectileShapeDeparture(lowerProjectileShapeDeparture(origin + lowerProjectileShapeDeparture(drift)) + lowerProjectileShapeDeparture(near)) - anchor[axis],
      );
      const uHigh: number = upperProjectileShapeDeparture(
        upperProjectileShapeDeparture(upperProjectileShapeDeparture(origin + upperProjectileShapeDeparture(drift)) + upperProjectileShapeDeparture(far)) - anchor[axis],
      );
      const vAbs: number = Math.max(Math.abs(vLow), Math.abs(vHigh));
      const uAbs: number = Math.max(Math.abs(uLow), Math.abs(uHigh));
      speed2 =
        upperProjectileShapeDeparture(speed2 + upperProjectileShapeDeparture(vAbs * vAbs));
      offset2 =
        upperProjectileShapeDeparture(offset2 + upperProjectileShapeDeparture(uAbs * uAbs));
      projection = lowerProjectileShapeDeparture(
        projection +
          lowerProjectileShapeDeparture(
            Math.min(uLow * vLow, uLow * vHigh, uHigh * vLow, uHigh * vHigh),
          ),
      );
    }
    return {
      speed: sqrtProjectileShapeDepartureUpper(speed2),
      offsetNorm: sqrtProjectileShapeDepartureUpper(offset2),
      projection,
    };
  };
}
