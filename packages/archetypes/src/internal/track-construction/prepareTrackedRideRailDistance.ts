import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieTrackedRide } from "@automovie/interface";

/**
 * Hold the first and last distances and retain each authored key exactly.
 *
 * @param keys Time keys in increasing time, at least one.
 * @returns The rail distance at a film time, linear between keys.
 */
export function prepareTrackedRideRailDistance(
  keys: readonly IAutoMovieTrackedRide.IMark[],
): (t: number) => number {
  const first: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      keys.length,
      (index: number): number => keys[index]!.time,
    );
  return (t: number): number => {
    const index: number = first(t);
    if (index === keys.length) return keys[index - 1]!.distance;
    const next: IAutoMovieTrackedRide.IMark = keys[index]!;
    if (index === 0 || t === next.time) return next.distance;
    const prior: IAutoMovieTrackedRide.IMark = keys[index - 1]!;
    const u: number = (t - prior.time) / (next.time - prior.time);
    return prior.distance + u * (next.distance - prior.distance);
  };
}
