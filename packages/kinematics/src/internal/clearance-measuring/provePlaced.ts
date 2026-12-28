import type { IAutoMovieMotionInterval } from "@automovie/interface";
import {
  AutoMoviePhysicsClearance,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { IAskedPair } from "../staging-reporting/IAskedPair";
import type { IPlacedUnits } from "../staging-reporting/IPlacedUnits";
import type { IPairBreach } from "./IPairBreach";
import type { IProvenPair } from "./IProvenPair";

/**
 * Prove over a time what placed units keep, seen from the last link that carries both.
 *
 * Every way is proven between the seconds at which a place jumps, and both sides of such a second
 * are read. A pair that breaks its gap tells each time in which it does, with the deepest place of it.
 *
 * @param pairs Pairs whose units all have a known way.
 * @param time Seconds within which the begin and the end of a breach are told.
 * @returns One entry for each pair in their order.
 */
export function provePlaced(
  { bodies, breaks, bend, knots, place, prove, slots, vary }: IPlacedUnits,
  pairs: readonly IAskedPair[],
  { start, end }: IAutoMovieMotionInterval,
  time: number,
): readonly IProvenPair[] {
  const borders: readonly number[] = [
    start,
    ...breaks.filter((second) => second > start && second < end),
    end,
  ];
  const proven = pairs.map((pair) => ({
    pair,
    least: Infinity,
    breaches: [] as IPairBreach[],
    open: [] as IProvenPair["open"][number][],
  }));
  const pending = new Map<number, {
    readonly pair: AutoMoviePhysicsClearanceProof.IPair;
    readonly breaches: IPairBreach[];
    readonly index: number;
  }[]>();
  // One proof has one slack for all of its pairs.
  const bySlack: Map<number, (typeof proven)[number][]> = new Map();
  for (let i: number = 0; i < proven.length; ++i) {
    const entry = proven[i]!;
    const slack: number = entry.pair.law.slack;
    let group = bySlack.get(slack);
    if (group === undefined) {
      group = [];
      bySlack.set(slack, group);
    }
    group.push(entry);
  }
  for (const [slack, own] of bySlack) {
    const asked: readonly AutoMoviePhysicsClearanceProof.IPair[] = own.map(
      ({ pair: { a, b, law: { gap, isFirstInside, type } } }) => {
        const [first, second] = type === "inside" && !isFirstInside
          ? [b, a]
          : [a, b];
        return {
          type: type === "inside" ? "inside" : "apart",
          a: slots[first]!,
          b: slots[second]!,
          gap,
        };
      },
    );
    for (let part: number = 1; part < borders.length; ++part) {
      const interval: IAutoMovieMotionInterval = {
        start: borders[part - 1]!,
        end: borders[part]!,
      };
      const answers = prove({
        pairs: asked,
        domain: [{ from: interval.start, to: interval.end }],
        place: (at, out) =>
          place(
            at[0]!,
            at[0]! > interval.start && at[0]! >= interval.end ? "left" : "right",
            out,
          ),
        vary,
        bend,
        slack,
        resolution: Float64Array.of(time),
        until: "each",
        most: mostPoses(interval, time),
      }).value;
      for (const { pair: number, least, reason, spans, type } of answers) {
        const one = own[number]!;
        one.least = Math.min(one.least, least);
        if (type === "untested" || (type === "undecided" &&
          spans.length === 0)) {
          one.open.push({ interval, missing: reason! });
          continue;
        }
        for (const { from, to, missed, worst } of spans) {
          const during: IAutoMovieMotionInterval = {
            start: from[0]!,
            end: to[0]!,
          };
          if (worst === null) {
            one.open.push({ interval: during, missing: reason ?? SPENT });
            continue;
          }
          // A flat minimum that lasts until the last pose cannot be avoided by an interior detour.
          const { at, distance } = missed.to !== null && missed.to.distance <= worst.distance
            ? missed.to
            : worst;
          one.breaches.push({
            interval: during,
            startsBelow: missed.from !== null,
            endsBelow: missed.to !== null,
            least: distance,
            worst: at[0]!,
          });
          // Distance slack can settle a whole neighbourhood of the deepest
          // observation. Its piece may end at a still deeper turn. Compare
          // both ends inside this breach, leaving its proven borders intact.
          if (knots === undefined || knots.length <= 2 || distance <= least)
            continue;
          let low = 0;
          let high = knots.length;
          while (low < high) {
            const mid = (low + high) >>> 1;
            if (knots[mid]! < at[0]!) low = mid + 1;
            else high = mid;
          }
          const next = knots[low] === at[0] ? low + 1 : low;
          for (const i of [low - 1, next]) {
            const knot = knots[i];
            if (
              knot === undefined ||
              knot <= during.start ||
              knot >= during.end
            )
              continue;
            const group = pending.get(knot) ?? [];
            group.push({
              pair: asked[number]!,
              breaches: one.breaches,
              index: one.breaches.length - 1,
            });
            pending.set(knot, group);
          }
        }
      }
    }
  }
  // All pairs and slack groups at one knot share a single placement.
  if (pending.size > 0) {
    const places = new Float64Array(7 * bodies.links.length);
    // Each proof pair keeps its identity across intervals. Gather the
    // geometry just once, then request only the slots needed at each knot.
    const numbers = new Map<AutoMoviePhysicsClearanceProof.IPair, number>();
    for (const group of pending.values())
      for (const { pair } of group)
        if (!numbers.has(pair)) numbers.set(pair, numbers.size);
    const read = AutoMoviePhysicsClearance.prepare({ bodies, pairs: [...numbers.keys()] });
    for (const [second, group] of pending) {
      place(second, "right", places);
      const readings = read(places, undefined, group.map(({ pair }) => numbers.get(pair)!)).value;
      for (const [i, { breaches, index }] of group.entries()) {
        const reading = readings[i];
        const before = breaches[index]!;
        if (reading?.exact && reading.distance < before.least)
          breaches[index] =
            { ...before, least: reading.distance, worst: second };
      }
    }
  }
  return proven;
}

const SPENT: string = "The distance was not proven within the poses that were allowed.";

/**
 * Greatest number of poses for one proof, against a pair whose distance never leaves its limit.
 *
 * Halving a time down to the resolution everywhere places at most twice as many poses as it has
 * parts. The walk does so once, and once more when it looks for the deepest place of each breach.
 * Finer than the resolution it halves only around single seconds, for which the rest is enough.
 */
function mostPoses(
  { start, end }: IAutoMovieMotionInterval,
  time: number,
): number {
  return 4 * Math.ceil((end - start) / time) + 1024;
}
