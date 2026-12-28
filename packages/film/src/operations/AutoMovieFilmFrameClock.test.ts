import type { IAutoMovieFilmFrameClock, IAutoMovieProductionFrameRate } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "./AutoMovieFilmFrameClock";

const clock: IAutoMovieFilmFrameClock = new AutoMovieFilmFrameClock();
const ntsc: IAutoMovieProductionFrameRate = { numerator: 30000, denominator: 1001 };

test("distinguishes an encoder rate from a decimal rate and rebases off-grid cuts", (): void => {
  assert.deepEqual(clock.rate(30000 / 1001).value, ntsc);
  assert.deepEqual(clock.rate(29.97).value, { numerator: 2997, denominator: 100 });
  assert.equal(clock.rate(0).success, false);
  const rate: IAutoMovieProductionFrameRate = { numerator: 24000, denominator: 1001 };
  assert.equal(clock.frameCount(9009 / 24000, rate, "exact").value, 9);
  assert.equal(clock.frameCount(9 / (24000 / 1001), rate, "exact").value, 9);
  assert.equal(clock.frameCount(9009 / 24000 + 2 ** -54, rate, "exact").success, false);
  assert.equal(clock.frameCount(0.375, rate, "exact").success, false);
  for (const mode of ["floor", "ceiling"] as const) {
    assert.equal(clock.frameCount(0, rate, mode).value, 0);
    assert.equal(clock.frameCount(9009 / 24000, rate, mode).value, 9);
    assert.equal(clock.frameCount(9 / (24000 / 1001), rate, mode).value, 9);
    assert.equal(clock.frameCount(0.375, rate, mode).value, mode === "floor" ? 8 : 9);
    assert.equal(clock.frameCount(9009 / 24000 + 2 ** -54, rate, mode).value, mode === "floor" ? 9 : 10);
    const third = { numerator: 3, denominator: 1 };
    assert.equal(clock.frameCount((Number.MAX_SAFE_INTEGER - 2) / 3, third, mode).success, false);
  }
  assert.equal(clock.seconds(3, rate, 3, 0.125).value, 0);
  assert.equal(clock.seconds(4, rate, 3, 0.125).value, 1004 / 24000);
  assert.equal(clock.seconds(4, rate, 3).value, 1001 / 24000);
  // Single-rounded exact rational subtraction avoids double-rounding drift.
  const opening1: number = clock.seconds(1, rate).value!;
  assert.equal(clock.seconds(3, rate, 1, opening1).value, 2002 / 24000);
  assert.notEqual(clock.seconds(3, rate, 1, opening1).value, clock.seconds(3, rate).value! - opening1);
  assert.equal(clock.seconds(10, rate, 1, opening1).value, 9009 / 24000);
  assert.notEqual(clock.seconds(10, rate, 1, opening1).value, clock.seconds(10, rate).value! - opening1);
  assert.equal(clock.seconds(0, rate, 0, 0).value, 0);
  assert.equal(clock.seconds(9, rate, 0, 0).value, 9009 / 24000);
  // Refuse openings that do not belong to originFrame, even at frame === originFrame.
  for (const [frame, origin, bad] of [
    [0, 0, Number.EPSILON],
    [2, 0, 0.05],
    [1, 1, 0],
    [3, 1, 0],
    [1, 1, clock.seconds(2, rate).value!],
    [3, 1, clock.seconds(2, rate).value!],
    [2, 2, clock.seconds(3, rate).value!],
    [3, 3, clock.seconds(2, rate).value!],
    [3, 1, -1],
    [3, 1, Infinity],
  ] as const) {
    const refused = clock.seconds(frame, rate, origin, bad);
    assert.equal(refused.success, false, `expected refusal for frame=${frame} origin=${origin} opening=${bad}`);
    assert.ok(refused.errors.some((error): boolean => error.path === "$input.openingSecond"));
  }
});

test("keeps stream timestamps exact and rejects partial frames", (): void => {
  const rate: ReturnType<IAutoMovieFilmFrameClock["rate"]> = clock.rate([60000, 2002]);
  assert.ok(rate.success);
  assert.deepEqual(rate.value, ntsc);
  const step: ReturnType<IAutoMovieFilmFrameClock["ticksPerFrame"]> =
    clock.ticksPerFrame([1, 90000], rate.value);
  assert.ok(step.success);
  assert.equal(step.value, 3003);
  assert.equal(clock.boundary(30000, step.value).value, 90090000);
  assert.equal(clock.frame(90090000, step.value).value, 30000);
  assert.equal(clock.frame(90089999, step.value).success, false);
  assert.equal(clock.ticksPerFrame([1, 48000], ntsc).success, false);
  assert.equal(clock.frame(0, 0).success, false);
});

test("rounds the binary duration once and preserves large integral identities", (): void => {
  const max: number = Number.MAX_SAFE_INTEGER;
  const rate: IAutoMovieProductionFrameRate = { numerator: max, denominator: max - 1 };
  assert.equal(clock.seconds(max, rate).value, max - 1);
  assert.equal(clock.frameCount(max - 1, rate).value, max);
  assert.equal(clock.boundary(max, 2).success, false);
  assert.equal(clock.frameCount(max, ntsc).success, false);
  assert.equal(clock.frameCount(0, ntsc).success, false);
  assert.equal(clock.frameCount(0.5, { numerator: 3, denominator: 1 }).value, 2);
  // Binary64 1/6 is just below one sixth. A rounded product would tie.
  assert.equal(clock.frameCount(1 / 6, { numerator: 3, denominator: 1 }).value, 0);
});

test("reports all independent clock errors in path order", (): void => {
  const result: ReturnType<IAutoMovieFilmFrameClock["gridTick"]> = clock.gridTick({
    frame: -1, frameRate: { numerator: 0, denominator: 0.5 },
    ticksPerSecond: Number.MAX_SAFE_INTEGER + 1, rounding: "floor",
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error): string => error.path), [
    "$input.frame", "$input.frameRate.denominator", "$input.frameRate.numerator",
    "$input.ticksPerSecond",
  ]);
});

test("computes floor, ceiling and nearest grid ticks across unrelated rates and tick bases", (): void => {
  // 1 frame at 30000/1001 fps on 48000 Hz = 48000 * 1001 / 30000 = 1601.6 ticks.
  const ntsc30 = { numerator: 30000, denominator: 1001 };
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc30, ticksPerSecond: 48_000, rounding: "floor" }).value, 1601);
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc30, ticksPerSecond: 48_000, rounding: "ceiling" }).value, 1602);
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc30, ticksPerSecond: 48_000, rounding: "nearest" }).value, 1602);
  // 1 frame at 24000/1001 fps on 44100 Hz = 44100 * 1001 / 24000 = 1839.3375 ticks.
  const ntsc24 = { numerator: 24000, denominator: 1001 };
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc24, ticksPerSecond: 44_100, rounding: "floor" }).value, 1839);
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc24, ticksPerSecond: 44_100, rounding: "ceiling" }).value, 1840);
  assert.equal(clock.gridTick({ frame: 1, frameRate: ntsc24, ticksPerSecond: 44_100, rounding: "nearest" }).value, 1839);
  // Exact integral step: 5 frames at 25/1 fps on 90000 Hz = 18000 ticks under all modes.
  const pal = { numerator: 25, denominator: 1 };
  for (const rounding of ["floor", "ceiling", "nearest"] as const)
    assert.equal(clock.gridTick({ frame: 5, frameRate: pal, ticksPerSecond: 90_000, rounding }).value, 18_000);
  // Exact half-tick tie rounds half-up: 1 frame at 2/1 fps on 3 Hz = 1.5 -> nearest 2.
  assert.equal(clock.gridTick({ frame: 1, frameRate: { numerator: 2, denominator: 1 }, ticksPerSecond: 3, rounding: "nearest" }).value, 2);
});

test("steps to neighbouring frame boundaries across fractional and integral rates with origin", (): void => {
  const ntsc24: IAutoMovieProductionFrameRate = { numerator: 24000, denominator: 1001 };
  // Mid-frame instant (0.375 lies between frame 8 = 8008/24000 and frame 9 = 9009/24000).
  assert.equal(clock.step(0.375, ntsc24, -1).value, 8008 / 24000);
  assert.equal(clock.step(0.375, ntsc24, 1).value, 9009 / 24000);
  // Exact boundary steps to adjacent boundaries in both directions, including k / fps representation.
  assert.equal(clock.step(9009 / 24000, ntsc24, -1).value, 8008 / 24000);
  assert.equal(clock.step(9009 / 24000, ntsc24, 1).value, 10010 / 24000);
  assert.equal(clock.step(9 / (24000 / 1001), ntsc24, -1).value, 8008 / 24000);
  assert.equal(clock.step(9 / (24000 / 1001), ntsc24, 1).value, 10010 / 24000);
  // Origin clamping: at origin, -1 stays at origin and +1 moves to frame 1; before origin, both land on origin.
  const pal: IAutoMovieProductionFrameRate = { numerator: 25, denominator: 1 };
  assert.equal(clock.step(2.5, pal, -1, 2.5).value, 2.5);
  assert.equal(clock.step(2.5, pal, 1, 2.5).value, 2.54);
  assert.equal(clock.step(1.0, pal, -1, 2.5).value, 2.5);
  assert.equal(clock.step(1.0, pal, 1, 2.5).value, 2.5);
  assert.equal(clock.step(2.55, pal, -1, 2.5).value, 2.54);
  assert.equal(clock.step(2.55, pal, 1, 2.5).value, 2.58);
  // Stepping forward and backward across nonzero-origin boundaries does not stall on binary64 subtraction drift.
  assert.equal(clock.step(2.54, pal, -1, 2.5).value, 2.5);
  assert.equal(clock.step(2.54, pal, 1, 2.5).value, 2.58);
  assert.equal(clock.step(2.58, pal, -1, 2.5).value, 2.54);
  assert.equal(clock.step(2.58, pal, 1, 2.5).value, 2.62);
  // Refuses invalid rate and overflowing inputs without throwing.
  const badRate = clock.step(1, { numerator: 0, denominator: 1 }, 1);
  assert.equal(badRate.success, false);
  const infiniteSeconds = clock.step(Infinity, pal, 1);
  assert.equal(infiniteSeconds.success, false);
});
