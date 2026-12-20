import { AutoMovieGeometryBuiltSpaceObservationOperations } from "../../operations/AutoMovieGeometryBuiltSpaceObservationOperations";
import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IStationPose } from "./IStationPose";

const vectorLength = AutoMovieGeometryVector3.length;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;
const OBSERVATION_EPSILON = AutoMovieGeometryBuiltSpaceObservationOperations.OBSERVATION_EPSILON;

/**
 * Aim one station at a target, or refuse it when the two coincide.
 */
export function aim(
  position: IAutoMovieVector3,
  target: IAutoMovieVector3,
): IStationPose {
  const offset: IAutoMovieVector3 = subtract(target, position);
  const length: number = vectorLength(offset);
  if (length <= OBSERVATION_EPSILON) return null;
  return {
    position,
    direction: scale(offset, 1 / length),
    target,
  };
}
