import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

import type { ILineStop } from "../model-lines/ILineStop";
import { tautLine } from "../model-lines/tautLine";

/**
 * Measure how far a joint moves while its leader draws a line that keeps its length.
 *
 * The follower stands where the tight way is as long as at rest. It is followed from there in
 * small steps, by Newton's method, so that it stays on the side on which it rests. Between two
 * rows the way misses the length by no more than `reach`.
 *
 * @param stops What the line passes, by the travel of the leader and of the follower.
 * @param travel Travel of the leader.
 * @param reach How far the way may miss the length, metres.
 * @param probe A small travel of the follower, over which the change of the way is read.
 * @param stated Length of the line where its declaration gives one, metres.
 */
export function lineRows(
  stops: (leader: number, follower: number) => readonly ILineStop[],
  travel: number, reach: number, probe: number, stated?: number,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const rest: number = tautLine(stops(0, 0)).length;
  const slack: number = reach - Math.abs((stated ?? rest) - rest);
  if (!(rest > 0) || !(slack > 0))
    throw new RangeError("A line that drives a joint must be tight at rest");
  const miss = (leader: number, follower: number): number =>
    tautLine(stops(leader, follower)).length - rest;
  const rows: IAutoMovieAffordanceCoupling.IPoint[] = [{ leader: 0, follower: 0 }];
  let end: number = 0;
  for (let i: number = 1; i <= STEPS; ++i) end = settle(travel * (i / STEPS), end);
  append(0, 0, travel, end);
  return rows;

  function append(low: number, a: number, high: number, b: number): void {
    const straight: boolean = [0.25, 0.5, 0.75].every((share) =>
      Math.abs(miss(low + share * (high - low), a + share * (b - a))) <= slack);
    if (straight) {
      rows.push({ leader: high, follower: b });
      return;
    }
    const middle: number = low + (high - low) / 2;
    if (middle <= low || middle >= high)
      throw new RangeError("Cannot certify the line length to its radius");
    const between: number = settle(middle, a + (b - a) / 2);
    append(low, a, middle, between);
    append(middle, between, high, b);
  }

  function settle(leader: number, near: number): number {
    let follower: number = near;
    for (let step: number = 0; step < STEPS; ++step) {
      const wrong: number = miss(leader, follower);
      if (Math.abs(wrong) <= ROUNDING * rest) return follower;
      const slope: number = (miss(leader, follower + probe) - miss(leader, follower - probe)) /
        (2 * probe);
      if (!slope) break;
      follower -= wrong / slope;
    }
    throw new RangeError("A line cannot reach its moving endpoint");
  }
}

/** Steps along the travel, and at most of the search in each. */
const STEPS: number = 32;

/** The share of the length that counts as rounding. */
const ROUNDING: number = 1e-10;
