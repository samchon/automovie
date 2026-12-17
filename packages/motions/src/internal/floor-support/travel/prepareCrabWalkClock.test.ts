import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type { ICrabWalkClock } from "./ICrabWalkClock";
import { prepareCrabWalkClock } from "./prepareCrabWalkClock";

describe("prepareCrabWalkClock", () => {
  // Two cycles over 0.3 m, settling at 1 s and arriving at 5 s of a 6 s plan.
  const timing = {
    settled: 1,
    arrived: 5,
    end: 6,
    ratio: (second: number): number => Math.min(1, Math.max(0, (second - 1) / 4)),
  };

  test("divides the distance into equal strides and counts progress in cycles", () => {
    const clock: ICrabWalkClock = prepareCrabWalkClock({ distance: 0.3, cycles: 2 }, timing);
    assert.equal(clock.cycles, 2);
    assert.equal(clock.stride, 0.15);
    assert.equal(clock.end, 6);
    assert.equal(clock.settled, 1);
    assert.deepEqual([clock.progress(1), clock.progress(3), clock.progress(5)], [0, 1, 2]);
  });

  test("places the first and last cycle exactly at the settle and the arrival", () => {
    const clock: ICrabWalkClock = prepareCrabWalkClock({ distance: 0.3, cycles: 2 }, timing);
    assert.equal(clock.at(0), 1);
    assert.equal(clock.at(2), 5);
    // A linear travel reaches half a cycle a quarter of the way: 2 s.
    assert.equal(clock.at(0.5), 2);
  });

  test("inverts a minimum-jerk travel within 2^-40 of its span, in increasing order", () => {
    // Flash and Hogan (1985): s(u) = 10u^3 - 15u^4 + 6u^5.
    const share = (u: number): number => u * u * u * (10 - 15 * u + 6 * u * u);
    const clock: ICrabWalkClock = prepareCrabWalkClock(
      { distance: 1.2, cycles: 4 },
      { ...timing, ratio: (second: number) => share(Math.min(1, Math.max(0, (second - 1) / 4))) },
    );
    let previous: number = clock.at(0);
    for (const cycle of [0.5, 1, 1.5, 2, 2.5, 3, 3.5]) {
      const second: number = clock.at(cycle);
      assert.ok(second > previous);
      assert.ok(Math.abs(clock.progress(second) - cycle) < 1e-9, `${cycle}`);
      previous = second;
    }
    // Symmetric about the middle of the travel.
    assert.ok(Math.abs(clock.at(2) - 3) < 4 * 2 ** -40);
  });

  test("inverts the known travel without sampling its forward reader", () => {
    const clock: ICrabWalkClock = prepareCrabWalkClock(
      { distance: 1.2, cycles: 4 },
      {
        ...timing,
        ratio: (): number => assert.fail("unexpected forward search"),
        inverse: AutoMovieCoreMotionSampling.prepareMinimumJerkTime(),
      },
    );
    // A quarter of the duration covers 53/512 of a minimum-jerk move.
    for (const [cycle, time] of [[0, 1], [53 / 128, 2], [2, 3], [459 / 128, 4], [4, 5]] as const)
      assert.ok(Math.abs(clock.at(cycle) - time) < 4 * 2 ** -40);
  });
});
