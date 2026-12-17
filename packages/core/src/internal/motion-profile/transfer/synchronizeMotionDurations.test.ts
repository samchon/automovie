import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieCoreMotionProfile } from "../../../motion/evaluation/AutoMovieCoreMotionProfile";
import { synchronizeMotionDurations } from "./synchronizeMotionDurations";

function demand(
  least: number,
  ...blocked: [number, number | null][]
): AutoMovieCoreMotionProfile.IDurationDemand {
  return {
    least,
    blocked: blocked.map(
      ([left, right]: [number, number | null]): AutoMovieCoreMotionProfile.IBlockedDuration => ({
        left,
        right,
      }),
    ),
  };
}

/**
 * Ruckig's selection as its source writes it: sort every candidate, start at
 * the last minimum and take the first one that no participant blocks.
 */
function exhaustive(
  demands: readonly AutoMovieCoreMotionProfile.IDurationDemand[],
  least: number,
): number | undefined {
  return [
    least,
    ...demands.map(
      (d: AutoMovieCoreMotionProfile.IDurationDemand): number => d.least,
    ),
    ...demands.flatMap(
      (d: AutoMovieCoreMotionProfile.IDurationDemand): number[] =>
        d.blocked!.flatMap(
          (b: AutoMovieCoreMotionProfile.IBlockedDuration): number[] =>
            b.right === null ? [] : [b.right],
        ),
    ),
  ]
    .sort((a: number, b: number): number => a - b)
    .find(
      (time: number): boolean =>
        time >= least &&
        demands.every(
          (d: AutoMovieCoreMotionProfile.IDurationDemand): boolean =>
            time >= d.least &&
            d.blocked!.every(
              (b: AutoMovieCoreMotionProfile.IBlockedDuration): boolean =>
                time <= b.left || time >= (b.right ?? Infinity),
            ),
        ),
    );
}

describe("synchronizeMotionDurations", () => {
  test("waits for the slowest participant's minimum", () => {
    assert.equal(synchronizeMotionDurations([{ least: 2 }, { least: 3 }], 1), 3);
  });

  test("keeps a requested duration that no participant blocks", () => {
    assert.equal(synchronizeMotionDurations([demand(2), demand(3, [4, 6])], 3.5), 3.5);
  });

  test("leaves a blocked interval at its right end, but stays at its left end", () => {
    assert.equal(synchronizeMotionDurations([demand(2), demand(3, [4, 6])], 5), 6);
    assert.equal(synchronizeMotionDurations([demand(2), demand(3, [4, 6])], 4), 4);
  });

  test("chains through overlapping intervals of different participants", () => {
    assert.equal(synchronizeMotionDurations([demand(2, [5.5, 7]), demand(3, [4, 6])], 5), 7);
  });

  test("finds no duration past an interval with no right end", () => {
    assert.equal(synchronizeMotionDurations([demand(2, [4, null]), demand(3)], 0), 3);
    assert.equal(synchronizeMotionDurations([demand(2, [4, null]), demand(4)], 0), 4);
    assert.equal(synchronizeMotionDurations([demand(2, [4, null]), demand(5)], 0), undefined);
    assert.equal(
      synchronizeMotionDurations([demand(2, [4, null]), demand(3, [2.5, 4.5])], 0),
      undefined,
      "another participant's gap can push the arrival past the upper limit",
    );
  });

  test("agrees with the exhaustive candidate search over small integer demands", () => {
    const intervals: [number, number | null][] = [
      [0, 2], [1, 3], [1, 4], [2, 3], [3, 5], [2, null], [4, null],
    ];
    for (const a of intervals)
      for (const b of intervals)
        for (const c of intervals)
          for (const least of [0, 1, 2, 3, 4, 5]) {
            const demands: AutoMovieCoreMotionProfile.IDurationDemand[] = [
              demand(1, a, b),
              demand(0, c),
            ];
            assert.equal(
              synchronizeMotionDurations(demands, least),
              exhaustive(demands, least),
              JSON.stringify({ demands, least }),
            );
          }
  });
});
