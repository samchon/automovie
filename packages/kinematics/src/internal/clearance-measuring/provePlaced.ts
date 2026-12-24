import type { IAutoMovieMotionInterval } from "@automovie/interface";
import { AutoMoviePhysicsClearanceProof } from "@automovie/physics";

import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";

/**
 * Prove pairs of placed units over a time without a jump inside.
 *
 * @param pairs Pairs with one slack, whose units all have a known way.
 * @param gapOf Metres that a pair is asked to keep.
 * @param time The tolerance of time.
 * @returns One answer for each pair. One without a distance is `untested` with its reason, and the
 * others are proven.
 */
export function provePlaced(
  { bend, bodies, place, slots, vary }: IPlacedUnits,
  pairs: readonly IAskedPair[],
  gapOf: (pair: IAskedPair) => number,
  { start, end }: IAutoMovieMotionInterval,
  time: number,
): readonly AutoMoviePhysicsClearanceProof.IAnswer[] {
  const [first] = pairs;
  if (first === undefined) return [];
  return AutoMoviePhysicsClearanceProof.prove({
    bodies,
    place,
    vary,
    bend,
    slack: first.law.slack,
    pairs: pairs.map((pair) => {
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
    }),
    domain: [{ from: start, to: end }],
    resolution: Float64Array.of(time),
    until: "whole",
    most: POSES,
  }).value;
}

/** Greatest number of poses that one proof may place. It guards against a wrong declaration and never makes a pair clear. */
const POSES: number = 100_000;
