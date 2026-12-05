import {
  IAutoMovieGeometryResult,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryPose,
} from "@automovie/interface";

import { createGeometryActorReader } from "./createGeometryActorReader";

/**
 * Summarize an actor's sampled or held pose at shot-local seconds, reporting
 * world root position, joint count and motion-held status; lookup and time
 * failures throw.
 */
export function measureGeometryPose(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryPose,
): IAutoMovieGeometryResult {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );

  const sampled: ReturnType<ReturnType<typeof reader.preparePose>> = reader.preparePose(
    request.actor,
    request.shot,
  )(request.time);

  return {
    kind: "measurement",
    values: sampled,
  };
}
