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

const SEARCH = { windowSeconds: 0.25, minimumCorrelation: 0.3 };

function measure(shift: number): IAutoMovieMeasureLipSyncLag.IResult {
  return measureLipSyncLag({ channel: MOUTH, level: shifted(shift), fps: 24, ...SEARCH });
}

// ITU-R BT.1359-1: sound may lead the picture by at most 45 ms and trail it by
// at most 125 ms.
describe("measureLipSyncLag", (): void => {
  test("the last frame of the widened line is searchable at fractional rates", (): void => {
    const fps: number = 30000 / 1001;
    assert.equal(AutoMovieFilmSound.lipSyncWindowFrames(fps, 0.25), 8);
    for (const lag of [-8, 8])
      assert.equal(measureLipSyncLag({ channel: MOUTH, level: shifted(lag), fps, ...SEARCH }).lagFrames, lag);
    for (const rate of [Infinity, NaN, Number.MAX_VALUE])
      assert.throws(() => measureLipSyncLag({ channel: MOUTH, level: MOUTH, fps: rate, ...SEARCH }), RangeError);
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

  test("measures any channel in any unit, and counts the frames it rests on", (): void => {
    // A lamp that dims from 40 lux with the voice's own shape, three frames early.
    const lamp: number[] = MOUTH.map((value: number): number => 40 + 900 * value);
    const { lagFrames, samples, correlation } = measureLipSyncLag({ channel: lamp, level: shifted(3), fps: 24, ...SEARCH });
    assert.deepEqual([lagFrames, samples], [3, 69]);
    assert.ok(correlation > 0.9);
  });

  test("searches only the stated window and refuses to conclude below the stated correlation", (): void => {
    const narrow = measureLipSyncLag({ channel: MOUTH, level: shifted(5), fps: 24, windowSeconds: 0.05, minimumCorrelation: 0 });
    assert.ok(Math.abs(narrow.lagFrames) <= 2);
    const strict = measureLipSyncLag({ channel: MOUTH, level: shifted(5), fps: 24, windowSeconds: 0.05, minimumCorrelation: 0.99 });
    assert.equal(strict.verdict, "inconclusive");
    assert.equal(strict.lagFrames, narrow.lagFrames);
  });

  test("is inconclusive for a constant series", (): void => {
    assert.deepEqual(measureLipSyncLag({ channel: new Array(72).fill(3), level: shifted(0), fps: 24, ...SEARCH }), {
      lagFrames: 0,
      lagMilliseconds: 0,
      correlation: 0,
      samples: 0,
      verdict: "inconclusive",
    });
  });

  test("refuses series of different lengths and a nonpositive rate", (): void => {
    assert.throws((): unknown => measureLipSyncLag({ channel: MOUTH, level: MOUTH.slice(1), fps: 24, ...SEARCH }), /one length/);
    assert.throws((): unknown => measureLipSyncLag({ channel: MOUTH, level: MOUTH, fps: 0, ...SEARCH }), /positive rate/);
  });
});
