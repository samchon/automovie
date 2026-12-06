import {
  IAutoMovieGeometryResult,
  IAutoMovieVector3,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryDistance,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { createGeometryActorReader } from "./createGeometryActorReader";

/**
 * Measure Euclidean distance in world metres between point, landmark or
 * actor/bone selectors; invalid time or unresolved selectors throw.
 */
export function measureGeometryDistance(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryDistance,
): IAutoMovieGeometryResult {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );

  if (request.time !== undefined && request.time < 0)
    throw new Error(
      `Distance sample time ${request.time} is invalid. Choose a non-negative shot time.`,
    );

  const t: number = request.time ?? 0;

  const [left, right]: [IAutoMovieVector3, IAutoMovieVector3] = reader.prepareSelectorPair(
    request.from,
    request.to,
    props.design.world,
    request.shot,
  )(t);

  return {
    kind: "distance",
    meters: AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(left, right),
    ),
  };
}
