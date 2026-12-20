import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeasureLipSyncLag } from "@automovie/interface";

import { AutoMovieFilmSound } from "../../sound/AutoMovieFilmSound";
import { measureLipSyncLag } from "./measureLipSyncLag";

// Syllable-like pulses of uneven length and spacing over 72 frames, so only the
// true shift correlates fully.
const PULSES: readonly (readonly [number, number])[] = [[8, 4], [15, 3], [21, 6], [31, 2], [36, 5], [46, 3], [53, 7], [63, 3]];
const MOUTH: number[] = Array.from({ length: 72 }, (_: unknown, t: number): number =>
  PULSES.some(([start, length]): boolean => t >= start && t < start + length) ? 1 + 0.1 * (t % 3) : 0,
);

function shifted(shift: number): number[] {
  return MOUTH.map((_: number, t: number): number => MOUTH[t - shift] ?? 0);
}

function measure(shift: number): IAutoMovieMeasureLipSyncLag.IResult {
  return measureLipSyncLag({ mouth: MOUTH, level: shifted(shift), fps: 24 });
}

// ITU-R BT.1359-1: sound may lead the picture by at most 45 ms and trail it by
// at most 125 ms.
describe("measureLipSyncLag", (): void => {
  test("the last frame of the widened line is searchable at fractional rates", (): void => {
    const fps: number = 30000 / 1001;
    assert.equal(AutoMovieFilmSound.lipSyncWindowFrames(fps), 8);
    for (const lag of [-8, 8])
      assert.equal(measureLipSyncLag({ mouth: MOUTH, level: shifted(lag), fps }).lagFrames, lag);
    for (const rate of [Infinity, NaN, Number.MAX_VALUE])
      assert.throws(() => measureLipSyncLag({ mouth: MOUTH, level: MOUTH, fps: rate }), RangeError);
  });

  test("recovers constructed lags with frames x 1000 / 24 milliseconds and the worked verdicts", (): void => {
    const results: IAutoMovieMeasureLipSyncLag.IResult[] = [0, -1, -2, 5].map(measure);
    assert.deepEqual(
      results.map((result): [number, string] => [result.lagFrames, result.verdict]),
      [[0, "pass"], [-1, "pass"], [-2, "fail"], [5, "fail"]],
    );
    assert.ok(Math.abs(results[1]!.lagMilliseconds + 1000 / 24) < 1e-9);
    assert.ok(Math.abs(results[2]!.lagMilliseconds + 2000 / 24) < 1e-9);
    assert.ok(Math.abs(results[3]!.lagMilliseconds - 5000 / 24) < 1e-9);
  });

  test("is inconclusive for a constant series", (): void => {
    assert.deepEqual(measureLipSyncLag({ mouth: new Array(72).fill(3), level: shifted(0), fps: 24 }), {
      lagFrames: 0,
      lagMilliseconds: 0,
      correlation: 0,
      verdict: "inconclusive",
    });
  });

  test("refuses series of different lengths and a nonpositive rate", (): void => {
    assert.throws((): unknown => measureLipSyncLag({ mouth: MOUTH, level: MOUTH.slice(1), fps: 24 }), /one length/);
    assert.throws((): unknown => measureLipSyncLag({ mouth: MOUTH, level: MOUTH, fps: 0 }), /positive rate/);
  });
});
