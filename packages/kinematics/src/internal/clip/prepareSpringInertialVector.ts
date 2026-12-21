import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareSpringInertialValue } from "./prepareSpringInertialValue";

/**
 * Prepare a stateless closed-form critically damped vector offset decay.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:394-404 (MIT).
 */
export function prepareSpringInertialVector(
  offset: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  halfLife: number,
): (t: number) => IAutoMovieVector3 {
  const alongX = prepareSpringInertialValue(offset.x, velocity.x, halfLife);
  const alongY = prepareSpringInertialValue(offset.y, velocity.y, halfLife);
  const alongZ = prepareSpringInertialValue(offset.z, velocity.z, halfLife);
  return (t: number): IAutoMovieVector3 => ({
    x: alongX(t),
    y: alongY(t),
    z: alongZ(t),
  });
}
