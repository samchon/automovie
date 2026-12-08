import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieTrackedRide } from "@automovie/interface";

/**
 * Put one time key at each explicitly authored mark and crossed rail station.
 *
 * @param stations The path's rail station distances, increasing.
 * @param schedule The admitted time marks, starting at zero.
 * @returns The marks with a linearly timed key at each station strictly
 *   crossed between two of them.
 * @throws {Error} When a crossed station's key would not fall strictly between
 *   its marks.
 */
export function prepareTrackedRideKeys(
  stations: readonly number[],
  schedule: readonly IAutoMovieTrackedRide.IMark[],
): IAutoMovieTrackedRide.IMark[] {
  const keys: IAutoMovieTrackedRide.IMark[] = [schedule[0]!];
  const firstAt: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      stations.length,
      (index: number): number => stations[index]!,
    );
  for (let i: number = 1; i < schedule.length; ++i) {
    const from: IAutoMovieTrackedRide.IMark = schedule[i - 1]!;
    const to: IAutoMovieTrackedRide.IMark = schedule[i]!;
    const low: number = Math.min(from.distance, to.distance);
    const high: number = Math.max(from.distance, to.distance);
    if (high > low) {
      const cuts: number[] = stations
        .slice(firstAt(low), firstAt(high))
        .filter((sample: number): boolean => sample > low);
      if (to.distance < from.distance) cuts.reverse();
      for (const distance of cuts) {
        const ratio: number =
          (distance - from.distance) / (to.distance - from.distance);
        const time: number =
          from.time + ratio * (to.time - from.time);
        if (time <= keys[keys.length - 1]!.time || time >= to.time)
          throw new Error(
            `Tracked ride schedule[${i}] interval cannot represent its rail station keys`,
          );
        keys.push({ time, distance });
      }
    }
    keys.push(to);
  }
  return keys;
}
