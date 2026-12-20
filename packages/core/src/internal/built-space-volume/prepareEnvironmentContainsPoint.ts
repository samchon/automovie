import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSpaceSubtreeContainment } from "./prepareSpaceSubtreeContainment";
import { AutoMovieGeometryBuiltSpaceObservationOperations as SharedBuiltSpaceObservation } from "@automovie/geometry";
const requireBuiltSpace = SharedBuiltSpaceObservation.requireBuiltSpace;

/**
 * Prepare containment in a fixed logical space and its descendants; an
 * undeclared space id throws.
 */
export function prepareEnvironmentContainsPoint(
  environment: IAutoMovieBuiltEnvironment,
  spaceId: string,
): (point: IAutoMovieVector3) => boolean {
  requireBuiltSpace(environment, spaceId);
  return prepareSpaceSubtreeContainment(environment.spaces, spaceId);
}
