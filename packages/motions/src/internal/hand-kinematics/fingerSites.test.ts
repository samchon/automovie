import type { IAutoMovieMotionHumanHand, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fingerSites } from "./fingerSites";

type Digit = IAutoMovieMotionHumanHand.DigitSurface;

test("picks the digit sequence of least total wrist travel", () => {
  // Three presses along x; each digit's wrist stands off by its own lateral
  // offset, so the cheapest path is found by brute force over all sequences.
  const free: Digit[] = ["indexTip", "middleTip", "ringTip"] as Digit[];
  const lateral: Record<string, number> = { indexTip: 0.02, middleTip: 0, ringTip: -0.02 };
  const sites: number[] = [0, 0.03, 0.01];
  const presses = sites.map((x, i) => ({ site: `key${i}`, time: i, x }) as never);
  const wrist = (press: { x: number; digit: Digit }): IAutoMovieVector3 => ({
    x: press.x - lateral[press.digit]!,
    y: 0,
    z: 0,
  });
  const chosen = fingerSites(presses, free, wrist as never);
  const cost = (seq: readonly Digit[]): number =>
    seq.reduce((sum, digit, i) => {
      if (i === 0) return 0;
      const a = sites[i - 1]! - lateral[seq[i - 1]!]!;
      const b = sites[i]! - lateral[digit]!;
      return sum + Math.abs(a - b);
    }, 0);
  let best = Infinity;
  for (const a of free) for (const b of free) for (const c of free) best = Math.min(best, cost([a, b, c]));
  assert.equal(chosen.length, 3);
  assert.ok(Math.abs(cost(chosen) - best) < 1e-15);
});

test("keeps a press's authored digit and breaks ties in finger order", () => {
  const free: Digit[] = ["indexTip", "middleTip"] as Digit[];
  const presses = [
    { site: "a", time: 0 },
    { site: "b", time: 1, digit: "middleTip" },
  ] as never;
  // Every wrist place coincides, so every path costs nothing: the first
  // digit in finger order is kept, and the authored one is never replaced.
  const chosen = fingerSites(presses, free, (() => ({ x: 0, y: 0, z: 0 })) as never);
  assert.deepEqual(chosen, ["indexTip", "middleTip"]);
  assert.deepEqual(fingerSites([], free, (() => ({ x: 0, y: 0, z: 0 })) as never), []);
});
