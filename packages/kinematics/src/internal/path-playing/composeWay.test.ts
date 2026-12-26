import { AutoMovieGeometryCubicPieceOperations as Cubic } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { composeWay } from "./composeWay";

const scalar = (...coefficients: number[]): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.from(coefficients),
});

test("a composed joint respects its acceleration even when a Hermite fit overshoots", (): void => {
  // q(t) = t² − t⁴/4 has acceleration 2 − 3t². The endpoint Hermite cubic starts at 2.5.
  for (const sign of [-1, 1])
    for (const speed of [2, 1.25])
      check(scalar(0, sign, -sign / 4, 0), speed, 2);
});

test("a composed joint respects the speed between knots and still reaches both end states", (): void => {
  // q'(t) = 2t − 3.8t³ + 2.4t⁵ peaks below 0.601. The cubic fit reaches 0.625.
  for (const sign of [-1, 1])
    check(scalar(0, sign, -0.95 * sign, 0.4 * sign), 0.61, 3);
});

test("a composed joint with increasing speed has no extra peak before a stop", (): void => {
  // With s = 2t - t² and q = s/2 + s²/4, the velocity ends at zero.
  // Its acceleration is -2 + 3(1 - t)² and the timed hold follows unchanged.
  const progress: IAutoMovieStagedCurve = {
    ...scalar(0, 2, -1, 0, 1, 0, 0, 0),
    times: Float64Array.of(0, 1, 2),
  };
  const stopped = composeWay(scalar(0, 0.5, 0.25, 0), progress, 0, 0.1, { speed: 2, acceleration: 2 });
  assert.ok(typeof stopped !== "number");
  for (const t of [1, 1.5, 2]) {
    assert.ok(Math.abs(evaluateStagedCurve(stopped.curve, t)[0]! - 0.75) <= 1e-12);
    assert.equal(evaluateStagedCurve(stopped.curve, t, 1)[0], 0);
  }
  // q(t) = t² - t⁴/6 only speeds up. Two opposing ramps would introduce a peak.
  const rising = composeWay(scalar(0, 1, -1 / 6, 0), scalar(0, 0, 1, 0), 0, 0.1, { speed: 2, acceleration: 2 });
  assert.ok(typeof rising !== "number");
  for (const { times, coefficients } of [stopped.curve, rising.curve])
    for (let i: number = 0; i + 1 < times.length; ++i) {
      const a = Cubic.cubicRange(coefficients, 4 * i, 0, times[i + 1]! - times[i]!, 2);
      assert.ok(a.least >= (times === rising.curve.times ? 0 : -2));
      assert.ok(a.greatest <= 2);
    }
});

function check(way: IAutoMovieStagedCurve, speed: number, acceleration: number): void {
  const tolerance: number = 0.5;
  const answer = composeWay(way, scalar(0, 0, 1, 0), 2, tolerance, { speed, acceleration });
  assert.ok(typeof answer !== "number");
  const { curve } = answer;
  const { times, coefficients } = curve;
  assert.equal(times[0], 2);
  assert.equal(times.at(-1), 3);
  for (let i: number = 0; i + 1 < times.length; ++i) {
    const h: number = times[i + 1]! - times[i]!;
    const v = Cubic.cubicRange(coefficients, 4 * i, 0, h, 1);
    const a = Cubic.cubicRange(coefficients, 4 * i, 0, h, 2);
    assert.ok(Math.max(Math.abs(v.least), Math.abs(v.greatest)) <= speed + 1e-12);
    assert.ok(Math.max(Math.abs(a.least), Math.abs(a.greatest)) <= acceleration);
    if (i === 0) continue;
    const width: number = times[i]! - times[i - 1]!;
    assert.ok(Math.abs(Cubic.cubicValue(coefficients, 4 * (i - 1), width) - coefficients[4 * i]!) <= 1e-12);
    assert.ok(Math.abs(Cubic.cubicRate(coefficients, 4 * (i - 1), width) - coefficients[4 * i + 1]!) <= 1e-12);
  }
  for (const t of [0, 1]) {
    assert.ok(Math.abs(evaluateStagedCurve(curve, 2 + t)[0]! - evaluateStagedCurve(way, t)[0]!) <= 1e-12);
    assert.ok(Math.abs(evaluateStagedCurve(curve, 2 + t, 1)[0]! - 2 * t * evaluateStagedCurve(way, t, 1)[0]!) <= 1e-12);
  }
  for (let i: number = 0; i <= 64; ++i) {
    const t: number = i / 64;
    assert.ok(Math.abs(evaluateStagedCurve(curve, 2 + t)[0]! - evaluateStagedCurve(way, t * t)[0]!) <= answer.error + 1e-12);
  }
  assert.ok(answer.error <= tolerance);
}
