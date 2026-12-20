import type { IAutoMovieFilmFrameClock, IAutoMovieProductionFrameRate } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmFrameClock } from "./AutoMovieFilmFrameClock";

const clock: IAutoMovieFilmFrameClock = new AutoMovieFilmFrameClock();
const ntsc: IAutoMovieProductionFrameRate = { numerator: 30000, denominator: 1001 };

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

test("reports all independent clock errors in parameter order", (): void => {
  const result: ReturnType<IAutoMovieFilmFrameClock["gridTick"]> = clock.gridTick({
    frame: -1, frameRate: { numerator: 0, denominator: 0.5 },
    ticksPerSecond: Number.MAX_SAFE_INTEGER + 1, rounding: "floor",
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error): string => error.path), [
    "$input.frame", "$input.frameRate.numerator", "$input.frameRate.denominator",
    "$input.ticksPerSecond",
  ]);
});
