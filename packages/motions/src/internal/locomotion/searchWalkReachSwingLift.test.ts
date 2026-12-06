import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { IWalkReachSwingFoot } from "./IWalkReachSwingFoot";
import { WALK_REACH_SWING_SETTLED } from "./WALK_REACH_SWING_SETTLED";
import { searchWalkReachSwingLift } from "./searchWalkReachSwingLift";

/**
 * A foot whose lowest point rises `gain` metres for each metre of lift, from
 * `start` at no lift, counting its placements.
 */
function lifted(
  start: number,
  gain: (lift: number) => number,
): { placed: (lift: number) => IWalkReachSwingFoot; reads: () => number } {
  let reads: number = 0;
  return {
    placed: (lift: number): IWalkReachSwingFoot => {
      ++reads;
      const low: number = start + gain(lift);
      return {
        ankle: { x: 0, y: low + 0.08, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        low,
      };
    },
    reads: (): number => reads,
  };
}

describe("searchWalkReachSwingLift", () => {
  test("keeps a foot already clear at no lift", () => {
    const foot = lifted(0.03, (lift: number): number => lift);
    const read: IWalkReachSwingFoot = searchWalkReachSwingLift(
      foot.placed,
      0.015,
      0.5,
    );
    assert.equal(read.low, 0.03);
    assert.equal(foot.reads(), 1);
  });

  test("lifts by the penetration while a pass at least halves it", () => {
    // A lowest point that follows the lift one for one is settled in a pass.
    const foot = lifted(-0.04, (lift: number): number => lift);
    const read: IWalkReachSwingFoot = searchWalkReachSwingLift(
      foot.placed,
      0.015,
      0.5,
    );
    assert.ok(Math.abs(read.low - 0.015) <= WALK_REACH_SWING_SETTLED);
    assert.equal(foot.reads(), 2);
  });

  test("hands a slow gain to a bisection on the lift, settled to a micrometre", () => {
    // Gain 0.3 per metre: the first pass leaves 70 % of the penetration.
    // The exact lift is (0.015 + 0.04) / 0.3.
    const foot = lifted(-0.04, (lift: number): number => 0.3 * lift);
    const read: IWalkReachSwingFoot = searchWalkReachSwingLift(
      foot.placed,
      0.015,
      0.5,
    );
    assert.ok(
      Math.abs(read.low - 0.015) <= WALK_REACH_SWING_SETTLED,
      `${read.low}`,
    );
    assert.equal(read.ankle.y, read.low + 0.08);
  });

  test("raises a foot the hip's height cannot clear", () => {
    const foot = lifted(-0.04, (lift: number): number => 0.01 * lift);
    const read: IWalkReachSwingFoot = searchWalkReachSwingLift(
      foot.placed,
      0.015,
      0.5,
    );
    assert.equal(read.low, 0.015);
    // Placed at the ceiling, then raised by what it still sinks.
    assert.ok(Math.abs(read.ankle.y - (0.015 + 0.08)) < 1e-12);
  });

  test("halves the lift's bracket no finer than the settled micrometre", () => {
    // Between the first pass's lift and the hip, under 0.5 m wide, the
    // bisection to a micrometre takes at most nineteen halvings.
    const foot = lifted(-0.04, (lift: number): number => 0.3 * lift);
    searchWalkReachSwingLift(foot.placed, 0.015, 0.5);
    const halvings: number = Math.ceil(
      Math.log2(0.5 / WALK_REACH_SWING_SETTLED),
    );
    // The first two passes and the ceiling, then the halvings.
    assert.ok(foot.reads() <= 3 + halvings, `${foot.reads()} reads`);
  });
});
