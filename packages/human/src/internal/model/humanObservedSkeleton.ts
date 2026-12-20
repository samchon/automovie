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
 * Parent-relative translation follows Momentum 2bca5d672cd6
 * momentum/character/skeleton_state.cpp:86–121 and
 * momentum/test/character/skeleton_state_test.cpp:470–508. Section X is
 * transverse and Y is tangent. Rebuild Z after exchanging forward and left.
 */
export function humanObservedSkeleton(
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  return registeredPaths(observations, "T");
}
