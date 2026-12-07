import type { IAutoMovieVector3 } from "@automovie/interface";
import { length as vectorLength } from "../vectors/vector3/length";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import type { IStationPose } from "./IStationPose";
import { OBSERVATION_EPSILON } from "./OBSERVATION_EPSILON";

/**
 * Aim one station at a target, or refuse it when the two coincide.
 */
export function aim(
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IStationPose {
  const offset: IAutoMovieVector3 = subtract(
    target,
    position,
  );
  const length: number = vectorLength(offset);
  if (length <= OBSERVATION_EPSILON) return null;
  return {
    position,
    direction: scale(offset, 1 / length),
    target,
  };
}
