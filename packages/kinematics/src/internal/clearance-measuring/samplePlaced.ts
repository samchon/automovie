import type { IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMoviePhysicsClearanceReading } from "@automovie/physics";
import type { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import { seenSeconds } from "../motion-measuring/seenSeconds";
import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import type { ISampledPair } from "./ISampledPair";

/**
 * Read the distances of placed units wherever a movement is seen.
 *
 * @param pairs Pairs whose units all have a known way.
 * @param gapOf Metres from which on a lower bound of the distance is enough.
 * @returns One entry for each pair in their order.
 */
export function samplePlaced(
  { bodies, knots, place, slots }: IPlacedUnits,
  pairs: readonly IAskedPair[],
  gapOf: (pair: IAskedPair) => number,
  interval: IAutoMovieMotionInterval,
): readonly ISampledPair[] {
  if (pairs.length === 0) return [];
  const asked: readonly AutoMoviePhysicsClearanceProof.IPair[] = pairs.map(
    (pair) => {
      const { isFirstInside, type } = pair.law;
      const [a, b] = type === "inside" && !isFirstInside
        ? [pair.b, pair.a]
        : [pair.a, pair.b];
      return {
        type: type === "inside" ? "inside" : "apart",
        a: slots[a]!,
        b: slots[b]!,
        gap: gapOf(pair),
      };
    },
  );
  const missing: (string | null)[] = asked.map(
    ({ a, b }) => bodies.faults[a] ?? bodies.faults[b] ?? null,
  );
  const seconds: readonly number[] = seenSeconds(interval, knots);
  const distances: readonly Float64Array[] = pairs.map(
    () => new Float64Array(seconds.length),
  );
  const places: Float64Array = new Float64Array(7 * bodies.links.length);
  for (const [index, second] of seconds.entries()) {
    const open: readonly number[] = [...asked.keys()].filter(
      (pair) => missing[pair] === null,
    );
    if (open.length === 0) break;
    place(second, places);
    const read = AutoMoviePhysicsClearanceReading.read({
      bodies,
      places,
      pairs: open.map((pair) => asked[pair]!),
      near: 0,
    });
    // Whether two solids have a distance does not change with the pose.
    if (!read.success)
      for (const { reason, segments } of read.errors)
        missing[open[Number(segments[1])]!] = reason;
    for (const [number, one] of read.value.entries())
      if (one !== null) distances[open[number]!]![index] = one.distance;
  }
  return pairs.map((pair, number) => ({
    pair,
    missing: missing[number]!,
    seconds,
    distances: distances[number]!,
  }));
}
