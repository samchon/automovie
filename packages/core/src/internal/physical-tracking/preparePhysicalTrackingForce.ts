import type { IAutoMovieVector3 } from "@automovie/interface";

import { length } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/**
 * Prepare root positional PD with the next-step damping term solved
 * implicitly, capped at the maximum force. Gravity compensation stays explicit
 * in the caller's acceleration.
 */
export function preparePhysicalTrackingForce(
  dt: number,
): (
  error: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  mass: number,
  stiffness: number,
  damping: number,
  maximumForce: number,
) => IAutoMovieVector3 {
  return (
    error: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
    mass: number,
    stiffness: number,
    damping: number,
    maximumForce: number,
  ): IAutoMovieVector3 => {
    const value: IAutoMovieVector3 = scale(
      subtract(
        scale(error, stiffness),
        scale(velocity, damping + stiffness * dt),
      ),
      1 / (1 + (damping * dt + stiffness * dt * dt) / mass),
    );
    const magnitude: number = length(value);
    return magnitude > maximumForce
      ? scale(value, maximumForce / magnitude)
      : value;
  };
}
