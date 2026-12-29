import type { IAutoMoviePartSpace, IAutoMovieStagingBody } from "@automovie/interface";

import { resolveOccurrencePathForReplacement } from "./resolveOccurrencePathForReplacement";

/** Share repeat keys and expanded paths across the consumers of one space in one request. */
export function prepareReplacementPaths(
  space: IAutoMoviePartSpace | undefined,
): (placement: IAutoMovieStagingBody.IPlacement) => readonly string[] {
  type Placement = IAutoMovieStagingBody.IPlacement;
  let paths: Map<Placement, readonly string[]> | undefined;
  let keys: Map<IAutoMoviePartSpace.IChildRepeat, readonly string[]> | undefined;
  return (placement: Placement): readonly string[] => {
    if (!space || !placement.iterations.length) return placement.path;
    const known = paths?.get(placement);
    if (known) return known;
    keys ??= new Map();
    const path = resolveOccurrencePathForReplacement(placement, space, keys);
    paths ??= new Map();
    paths.set(placement, path);
    return path;
  };
}
