import type {
  IAutoMovieHumanError,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
} from "@automovie/interface";

import { registeredPaths } from "./registeredPaths";

/**
 * Construct a T-pose directly from registered landmarks in canonical metres.
 *
 * Parent-relative translation follows Momentum. Section X is transverse and Y is tangent.
 * Rebuild Z after exchanging forward and left.
 */
export function humanObservedSkeleton(
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  return registeredPaths(observations, "T");
}
