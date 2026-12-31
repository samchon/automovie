import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  IAutoMovieEnvironment,
  IAutoMoviePartSpace,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { placementMatches } from "../reader/placementMatches";

type Placement = IAutoMovieEnvironment.IPlacement;
type Replacement = IAutoMovieStagingBody.IPlacement;

/**
 * Resolve one occurrence for the picture, obstacle and pickup clock. Keep the
 * first declaration at a repeated address and scan only as far as requested.
 */
export function prepareReplacementLookup(
  placements: readonly Placement[],
  space?: IAutoMoviePartSpace,
): (replacement: Replacement) => Placement | undefined {
  const first = new Map<string, Placement>();
  let next = 0;
  let pathOf: ReturnType<typeof AutoMovieGeometryEnvironment.prepareReplacementPaths> | undefined;
  function find(path: readonly string[], iterations: readonly number[]): Placement | undefined {
    const key = JSON.stringify([path, iterations]);
    const known = first.get(key);
    if (known && placementMatches(known, { path, iterations })) return known;
    while (next < placements.length) {
      const item = placements[next++]!;
      const address = JSON.stringify([item.path, item.iterations]);
      if (!first.has(address)) first.set(address, item);
      if (address === key && placementMatches(item, { path, iterations })) return item;
    }
    return undefined;
  }
  return (replacement) => {
    const { path, iterations } = replacement;
    if (space && iterations.length) {
      pathOf ??= AutoMovieGeometryEnvironment.prepareReplacementPaths(space);
      const resolved = pathOf(replacement);
      if (resolved !== path) {
        const placed = find(resolved, iterations);
        if (placed) return placed;
      }
    }
    return find(path, iterations);
  };
}
