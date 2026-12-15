import assert from "node:assert/strict";
import { describe, test } from "vitest";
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

  // Work-count guard: the finished recoveries are summed once while preparing,
  // so a sample reads no effort, however many precede it, and its phase still
  // carries every earlier recovery's closed-form cycles.
  test("reads no effort while sampling as the efforts grow, and keeps every earlier recovery's cycles", (): void => {
    const eased = (u: number): number => 10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5;
    const lag = (u: number): number => u - (2.5 * u ** 4 - 3 * u ** 5 + u ** 6);
    for (const n of [3, 60]) {
      const raw = Array.from({ length: n }, (_unused: unknown, k: number) => ({
        from: 10 * k,
        duration: 5,
        rate: 12 + 6 * ((k % 3) + 1),
        depth: 0.004 + 0.002 * ((k % 4) + 1),
      }));
      let reads: number = 0;
      const efforts = raw.map((effort) => ({
        get from(): number { ++reads; return effort.from; },
        get duration(): number { ++reads; return effort.duration; },
        get rate(): number { ++reads; return effort.rate; },
        get depth(): number { ++reads; return effort.depth; },
      }));
      const clock = prepareClockEquineBreathing(efforts);
      const prepared: number = reads;
      const times: number[] = [2.5, 10 * n - 7.5, 0, 10 * n + 3, 31, 10 * (n - 1) + 4.75, 17.5, 1.25];
      for (const t of [...times, ...[...times].reverse()]) {
        const breath = clock(t);
        // Independent sum: rest cycles, every finished recovery's half, the current one's lag.
        let cycles: number = (12 * t) / 60;
        let rate: number = 12;
        let depth: number = 0.004;
        for (const effort of raw) {
          if (t < effort.from) continue;
          const u: number = Math.min(1, (t - effort.from) / effort.duration);
          cycles += ((effort.rate - 12) * effort.duration * lag(u)) / 60;
          if (u < 1) {
            rate += (effort.rate - 12) * (1 - eased(u));
            depth += (effort.depth - 0.004) * (1 - eased(u));
          }
        }
        const wrapped: number = Math.abs(breath.phase - (cycles - Math.floor(cycles)));
        assert.ok(Math.min(wrapped, 1 - wrapped) <= 1e-9, `${n} ${t}`);
        assert.ok(Math.abs(breath.rate - rate) <= 1e-12 && Math.abs(breath.depth - depth) <= 1e-12, `${n} ${t}`);
      }
      assert.equal(reads, prepared, `${n} efforts`);
    }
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
