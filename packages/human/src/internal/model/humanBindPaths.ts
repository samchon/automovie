import type {
  IAutoMovieHumanError,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieResult,
} from "@automovie/interface";

import { registeredPaths } from "./registeredPaths";

/** Retain the native bind station frames without publishing a second rest rig. */
export function humanBindPaths(
  observations: readonly IAutoMovieHumanInput.IObservation[],
): IAutoMovieResult<readonly IAutoMovieHumanSharedSkeleton.ILine[], IAutoMovieHumanError, null> {
  const paths: ReturnType<typeof registeredPaths> = registeredPaths(
    observations,
    "bind",
  );
  return paths.success
    ? { success: true, value: paths.value.centerlines }
    : paths;
}
