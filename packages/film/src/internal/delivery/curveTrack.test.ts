import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { curveTrack } from "./curveTrack";

/** Two pieces: `u^3` over 2 s, then `8 + 12 u - 5 u^2` over 1 s. */
const CURVE: IAutoMovieStagedCurve = {
  kind: "scalar", width: 1, times: Float64Array.of(1, 3, 4), coefficients: Float64Array.of(0, 0, 0, 1, 8, 12, -5, 0),
};

/** The spline of the format between two keys, by its published formula. */
function hermite(track: ReturnType<typeof curveTrack>, from: number, to: number, seconds: number): number {
  const length: number = to - from;
  const t: number = (seconds - from) / length;
  const [v0, v1]: readonly number[] = [track.read(from)[0]!, track.read(to, "before")[0]!];
  const [b0, a1]: readonly number[] = [track.derivative(from, "after")[0]!, track.derivative(to, "before")[0]!];
  return (2 * t ** 3 - 3 * t ** 2 + 1) * v0! + length * (t ** 3 - 2 * t ** 2 + t) * b0! +
    (3 * t ** 2 - 2 * t ** 3) * v1! + length * (t ** 3 - t ** 2) * a1!;
}

test("the keys and rates of a curve give the curve back", (): void => {
  const track: ReturnType<typeof curveTrack> = curveTrack(CURVE, { start: 1, end: 4 });
  assert.deepEqual(track.times, [0, 2, 3]);
  for (const seconds of [0.3, 1, 1.7]) assert.ok(Math.abs(hermite(track, 0, 2, seconds) - seconds ** 3) < 1e-12);
  for (const u of [0.2, 0.9]) assert.ok(Math.abs(hermite(track, 2, 3, 2 + u) - (8 + 12 * u - 5 * u ** 2)) < 1e-12);
});

test("a clip can begin inside a piece, and the curve rests outside its keys", (): void => {
  const track: ReturnType<typeof curveTrack> = curveTrack(CURVE, { start: 2, end: 6 });
  assert.deepEqual(track.times, [0, 1, 2, 4]);
  assert.ok(Math.abs(hermite(track, 0, 1, 0.5) - 1.5 ** 3) < 1e-12);
  assert.equal(hermite(track, 2, 4, 3), 15);
  assert.equal(track.derivative(2, "before")[0], 2);
  assert.equal(track.derivative(2, "after")[0], 0);
});

test("a curve that comes again is written out with what it gains", (): void => {
  // A sawtooth of 1 m in 2 s that goes on where it stood.
  const track: ReturnType<typeof curveTrack> = curveTrack({
    kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: Float64Array.of(0, 0.5, 0, 0),
    repeats: { count: 3, rise: Float64Array.of(1) },
  }, { start: 0, end: 7 });
  assert.deepEqual(track.times, [0, 2, 4, 6, 7]);
  for (const seconds of [0, 1, 2, 3.5, 4, 5, 6]) assert.ok(Math.abs(track.read(seconds)[0]! - seconds / 2) < 1e-12);
  assert.equal(track.read(7)[0], 3);
  assert.equal(track.derivative(6, "before")[0], 0.5);
  assert.equal(track.derivative(6, "after")[0], 0);
});

test("a key gives the rates of both sides when the start and the knot are no round numbers", (): void => {
  // The rate goes from 1 to -1 at 0.9 s. 0.2 + (0.9 - 0.2) lies one rounding below 0.9.
  assert.ok(0.2 + (0.9 - 0.2) < 0.9);
  const track: ReturnType<typeof curveTrack> = curveTrack({
    kind: "scalar", width: 1, times: Float64Array.of(0, 0.9, 1.5), coefficients: Float64Array.of(0, 1, 0, 0, 0.9, -1, 0, 0),
  }, { start: 0.2, end: 1.5 });
  const [, key]: readonly number[] = track.times;
  assert.deepEqual([track.derivative(key!, "before")[0], track.derivative(key!, "after")[0]], [1, -1]);
});