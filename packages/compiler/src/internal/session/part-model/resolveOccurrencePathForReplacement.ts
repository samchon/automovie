import type {
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { prepareReplacementPaths } from "./prepareReplacementPaths";

/** Resolve an isolated replacement without retaining any other space's repeat keys. */
export function resolveOccurrencePathForReplacement(
  replaces: IAutoMovieStagingBody.IPlacement,
  space?: IAutoMoviePartSpace,
): readonly string[] {
  return prepareReplacementPaths(space)(replaces);
}
