import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareClockEquineBreathing } from "./prepareClockEquineBreathing";

describe("prepareClockEquineBreathing", (): void => {
  test("breathes 12 per minute at 0.004 m without an effort", (): void => {
    const clock = prepareClockEquineBreathing([]);
    for (const [t, phase] of [
      [0, 0],
      [2.5, 0.5],
      [6.25, 0.25],
    ] as const)
      assert.deepEqual(clock(t), {
        phase,
        rate: 12,
        depth: 0.004,
        locked: false,
      });
  });

  test("recovers from its effort along minimum jerk and integrates the rate in closed form", (): void => {
    // 72 per minute and 0.024 m fall to rest over 10 s: the excess 60 per
    // minute adds ∫(1 - s) = 1/2 of 10 s, five cycles, to the rest's two.
    const clock = prepareClockEquineBreathing([
      { from: 0, duration: 10, rate: 72, depth: 0.024 },
      { from: 30, duration: 10, rate: 72, depth: 0.024 },
    ]);
    const start = clock(0);
    assert.equal(start.phase, 0);
    assert.equal(start.rate, 72);
    assert.ok(Math.abs(start.depth - 0.024) < 1e-17);

    // At u = 1/2, s = 1/2 and ∫₀^½(1 - s) = 1/2 - 5/64 = 27/64.
    const middle = clock(5);
    assert.ok(Math.abs(middle.phase - (1 + (10 * 27) / 64 - 5)) < 1e-12);
    assert.ok(Math.abs(middle.rate - 42) < 1e-12);
    assert.ok(Math.abs(middle.depth - 0.014) < 1e-17);

    const rested = clock(20);
    assert.equal(rested.rate, 12);
    assert.equal(rested.depth, 0.004);
    assert.ok(Math.abs(rested.phase) < 1e-12 || Math.abs(rested.phase - 1) < 1e-12);

    // 40 s at rest is 8 cycles and both recoveries add 5: phase 0 again.
    const after = clock(40);
    assert.ok(Math.abs(after.phase) < 1e-12 || Math.abs(after.phase - 1) < 1e-12);
    assert.equal(after.locked, false);
  });

  test("keeps the phase continuous as a recovery ends", (): void => {
    const clock = prepareClockEquineBreathing([
      { from: 1, duration: 3, rate: 30, depth: 0.01 },
    ]);
    const before: number = clock(4 - 1e-9).phase;
    const at: number = clock(4).phase;
    assert.ok(Math.abs(at - before) < 1e-8);
  });
});
