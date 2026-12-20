import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanError,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
} from "@automovie/interface";

import { registeredPaths } from "./registeredPaths";

/** Internal kinematics projection. A partial path cannot supply a full rig or binding. */
export function humanObservedPaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
  joints: readonly AutoMovieHumanJointName[],
): IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieHumanError, null> {
  return registeredPaths(observations, "T", new Set(joints));
}
