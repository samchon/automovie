import type { AutoMovieEngineKeyframeSearch } from "@automovie/engine";

/**
 * How far a ratio of the walk is from the nearest edge of a foot's plants.
 * Parameter windows: The foot's plants.
 * Returns: Infinity for a foot with none.
 */
export function prepareNearestEdge(
  windows: readonly AutoMovieEngineKeyframeSearch.IInterval[],
): (ratio: number) => number {
  return (ratio: number): number =>
    Math.min(
      ...windows.map(
        (window: AutoMovieEngineKeyframeSearch.IInterval): number =>
          Math.min(Math.abs(ratio - window.start), Math.abs(ratio - window.end)),
      ),
    );
}
