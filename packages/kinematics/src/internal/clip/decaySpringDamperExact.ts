import type { ISpringInertialState } from "./ISpringInertialState";

/**
 * Evaluate exact critically damped spring-damper inertialization decay purely
 * from elapsed time `dt = t - t0` with zero frame-history state.
 *
 * Adapted from orangeduck/Spring-It-On@4d97b497a7 common.h:198-201,394-404 and
 * inertialization.c:5-23 (MIT), upgraded from float32 `fast_negexp` to exact
 * float64 `Math.exp` with analytical velocity and acceleration.
 */
export function decaySpringDamperExact(
  offset: number,
  velocity: number,
  halfLife: number,
  dt: number,
): ISpringInertialState {
  if (halfLife <= 0)
    throw new RangeError("Spring inertialization needs a positive halfLife");
  const elapsed: number = dt > 0 ? dt : 0;
  const y: number = (2 * Math.LN2) / halfLife;
  const j1: number = velocity + offset * y;
  const eydt: number = Math.exp(-y * elapsed);
  return {
    offset: eydt * (offset + j1 * elapsed),
    velocity: eydt * (velocity - j1 * y * elapsed),
    acceleration: eydt * (-y * velocity - j1 * y * (1 - y * elapsed)),
  };
}
