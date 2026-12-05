import type { IHumanBikeGuidePath } from "./IHumanBikeGuidePath";
import { BIKE_GUIDE_SWING_SECONDS } from "./BIKE_GUIDE_SWING_SECONDS";

/**
 * The path distances at which the athlete comes to a stop: the start of each
 * pause of at least the swing time, and the path's end.
 */
export function findBikeGuideStops(path: Pick<IHumanBikeGuidePath, "times" | "distances">): number[] {
  const ends: number[] = [];
  let still: number | undefined;
  for (let i: number = 1; i < path.distances.length; ++i) {
    const moving: boolean =
      path.distances[i]! - path.distances[i - 1]! > 1e-5;
    if (moving) {
      if (
        still !== undefined &&
        path.times[i - 1]! - path.times[still]! >= BIKE_GUIDE_SWING_SECONDS &&
        path.distances[still]! > (ends.at(-1) ?? 0) + 1e-3
      )
        ends.push(path.distances[still]!);
      still = undefined;
    } else if (still === undefined) still = i - 1;
  }
  ends.push(path.distances.at(-1)!);
  return ends;
}
