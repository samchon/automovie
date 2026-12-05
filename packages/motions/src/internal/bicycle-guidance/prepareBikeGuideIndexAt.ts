import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IHumanBikeGuidePath } from "./IHumanBikeGuidePath";

/**
 * The first sample index at which the path has covered a distance.
 */
export function prepareBikeGuideIndexAt(path: IHumanBikeGuidePath): (distance: number) => number {
  return AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
    path.distances.length - 1,
    (index: number): number => path.distances[index]!,
  );
}
