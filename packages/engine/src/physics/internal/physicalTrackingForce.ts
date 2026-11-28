import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/*
 * Root positional PD with the next-step damping term solved implicitly, capped
 * at the maximum force. Gravity compensation stays explicit in the caller's
 * acceleration. The tracking facade and root external forcing share this one
 * owner, so neither imports the other.
 */
export function physicalTrackingForce(
  error: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  mass: number,
  stiffness: number,
  damping: number,
  maximumForce: number,
  dt: number,
): IAutoMovieVector3 {
  const value: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.scale(error, stiffness),
      AutoMovieEngineVector3.scale(velocity, damping + stiffness * dt),
    ),
    1 / (1 + (damping * dt + stiffness * dt * dt) / mass),
  );
  const length: number = AutoMovieEngineVector3.length(value);
  return length > maximumForce
    ? AutoMovieEngineVector3.scale(value, maximumForce / length)
    : value;
}
