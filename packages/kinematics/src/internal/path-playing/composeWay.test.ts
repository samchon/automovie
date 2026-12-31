import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { composeWay } from "./composeWay";
import { fitJointPiece } from "./fitJointPiece";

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
      const a = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, times[i + 1]! - times[i]!, 2);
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
    const v = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, h, 1);
    const a = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, 4 * i, 0, h, 2);
    assert.ok(Math.max(Math.abs(v.least), Math.abs(v.greatest)) <= speed + 1e-12);
    assert.ok(Math.max(Math.abs(a.least), Math.abs(a.greatest)) <= acceleration);
    if (i === 0) continue;
    const width: number = times[i]! - times[i - 1]!;
    assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicValue(coefficients, 4 * (i - 1), width) - coefficients[4 * i]!) <= 1e-12);
    assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, 4 * (i - 1), width) - coefficients[4 * i + 1]!) <= 1e-12);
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

test("subdividing an exact quadratic preserves acceleration under translation and reversal", (): void => {
  const observe = (span: number, offset: number, sign: number, begin: number, limited: boolean) => {
    // u(t) = (3t + t²)/4. A linear way through 16 units has constant acceleration of 8.
    // Extra knots describe the identical polynomial, including both sides of a very short interval.
    const cuts = [0, 0.5, 0.5 + span, 1];
    const progress: IAutoMovieStagedCurve = {
      ...scalar(...cuts.slice(0, -1).flatMap((t) => [t * (3 + t) / 4, 0.75 + t / 2, 0.25, 0])),
      times: Float64Array.from(cuts),
    };
    const way = scalar(offset, sign * 16, 0, 0);
    const limits = limited ? { speed: 20, acceleration: 8 } : undefined;
    const result = composeWay(way, progress, begin, 0.001, limits);
    assert.ok(typeof result !== "number");
    const { times, coefficients } = result.curve;
    const first = times.indexOf(begin + 0.5);
    assert.ok(first >= 0);
    const start = 4 * first;
    const actual = Array.from(coefficients.slice(start, start + 4));
    const rates = AutoMovieGeometryCubicPieceOperations.cubicRange(coefficients, start, 0, times[first + 1]! - times[first]!, 2);
    const sample = (t: number) => ({
      position: evaluateStagedCurve(result.curve, begin + t)[0]!,
      rate: evaluateStagedCurve(result.curve, begin + t, 1)[0]!,
    });
    return {
      span, offset, sign, begin, limited, actual, rates, pieces: times.length - 1,
      from: sample(0.5), to: sample(0.5 + span),
    };
  };
  const rows = [false, true].flatMap((limited) => [1 / 16, 1 / 536870912, 1 / 1073741824].flatMap((span) => [
    observe(span, 0, 1, 0, limited),
    observe(span, 64, -1, 3, limited),
  ]));
  const detail = JSON.stringify(rows);
  for (const { sign, span, offset, from, to, rates, pieces } of rows) {
    assert.equal(pieces, 3, detail);
    assert.equal(from.position, offset + sign * 7, detail);
    assert.equal(from.rate, sign * 16, detail);
    assert.equal(to.position, offset + sign * (7 + span * (16 + 4 * span)), detail);
    assert.equal(to.rate, sign * (16 + 8 * span), detail);
    assert.equal(rates.least, sign * 8, detail);
    assert.equal(rates.greatest, sign * 8, detail);
  }
});

test("a curved joint keeps the acceleration of the composition over a short pace change", (): void => {
  // The restriction of q(u) = 16u² to u(t) = t is quadratic even after a change of origin.
  // With u(t) = (3t + t²)/4 the composition is quartic and needs the cubic Hermite projection.
  const observations = [false, true].flatMap((curved) => [1 / 32, 1 / 536870912].map((span) => {
    const point = (t: number): number => curved ? t * (3 + t) / 4 : t;
    const rate = (t: number): number => curved ? 0.75 + t / 2 : 1;
    const cuts = [0, 0.5, 0.5 + span, 1];
    const clock = {
      ...scalar(...cuts.slice(0, -1).flatMap((t) => [point(t), rate(t), curved ? 0.25 : 0, 0])),
      times: Float64Array.from(cuts),
    };
    const result = composeWay(scalar(0, 0, 16, 0), clock, 0, 1, { acceleration: curved ? 66 : 32 });
    assert.ok(typeof result !== "number");
    const index = result.curve.times.indexOf(0.5);
    assert.ok(index >= 0);
    const local = Array.from(result.curve.coefficients.slice(4 * index, 4 * index + 4));
    // (3t + t²)² about t = 1/2 has t²,t³,t⁴ coefficients 19.5,8,1.
    // The Hermite interpolant of t⁴ on [0,h] is -h²t² + 2ht³.
    return { curved, span, local, expected: curved ? [19.5 - span * span, 8 + 2 * span] : [16, 0] };
  }));
  for (const { local, expected } of observations)
    assert.deepEqual(local.slice(2), expected, JSON.stringify(observations));
});

test("a speed limit does not repair a fabricated endpoint difference by changing the clock", (): void => {
  for (const span of [1 / 16, 1 / 536870912]) {
    const exact = Float64Array.of(7, 16, 4, 0);
    const end = AutoMovieGeometryCubicPieceOperations.cubicValue(exact, 0, span);
    const speed = AutoMovieGeometryCubicPieceOperations.cubicRate(exact, 0, span);
    const roundTrip = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(roundTrip, 0, span, 7, 16, end, speed);
    const limits = { speed: 20, acceleration: 8 };
    assert.equal(fitJointPiece(exact, span, limits), null);
    // At the acceleration limit the two endpoint speeds leave exactly one acceleration.
    // For an inconsistent secant the fit must leave the conflict to timing.
    assert.equal(fitJointPiece(roundTrip, span, limits), null);
    assert.equal(roundTrip[2], span === 1 / 16 ? 4 : -8);
    assert.equal(roundTrip[3], span === 1 / 16 ? 0 : 8 / span);
  }
});

test("constant progress has exactly zero rates on the resting side of each cut", (): void => {
  const progress: IAutoMovieStagedCurve = {
    ...scalar(0, 0, 0, 0, 0, 0.5, 0, 0, 0.5, 0, 0, 0, 0.5, 0.5, 0, 0, 1, 0, 0, 0),
    times: Float64Array.of(0, 1, 2, 3, 4, 5),
  };
  const rows = [-1, 1].map((sign) => {
    const way = scalar(32, 2 * sign, 4 * sign, 8 * sign);
    const answer = composeWay(way, progress, 5, 0.001);
    assert.ok(typeof answer !== "number");
    const { curve } = answer;
    assert.deepEqual(curve.times, Float64Array.of(5, 6, 7, 8, 9, 10));
    const sample = (at: number, side: "left" | "right"): readonly number[] => {
      const value = new Float64Array(1);
      const rate = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, at, side, value, rate);
      return [value[0]!, rate[0]!];
    };
    const stands = [0, 2, 4].map((i) => {
      const start = curve.times[i]!;
      const expected = evaluateStagedCurve(way, i / 4)[0]!;
      const part = Array.from(curve.coefficients.slice(4 * i, 4 * i + 4));
      const samples = [sample(start, "right"), sample(start + 0.5, "left"), sample(start + 1, "left")];
      return { expected, part, samples, signed: [...part, ...samples.flat()].map((value) => Object.is(value, -0)) };
    });
    const moving = [sample(6, "right"), sample(7, "left"), sample(8, "right"), sample(9, "left")];
    return { sign, stands, moving };
  });
  // A zero initial speed alone does not make a rest.
  for (const clock of [scalar(0, 0, 1, 0), scalar(0, 0, 0, 1)]) {
    const bent = composeWay(scalar(0, -2, 0, 0), clock, 0, 0.001);
    assert.ok(typeof bent !== "number");
    assert.equal(evaluateStagedCurve(bent.curve, 0.5, 1)[0], -2 * evaluateStagedCurve(clock, 0.5, 1)[0]!);
  }
  const detail: string = JSON.stringify(rows);
  for (const { sign, moving, stands } of rows) {
    assert.deepEqual(moving.map((pair) => pair[1]), [sign, 6 * sign, 6 * sign, 17 * sign], detail);
    for (const { expected, part, samples } of stands) {
      assert.deepEqual(part, [expected, 0, 0, 0], detail);
      for (const pair of samples) assert.deepEqual(pair, [expected, 0], detail);
    }
  }
});

test("a translated switch charges only the difference between its two cubic extensions", () => {
  const epoch = 2 ** 53;
  for (const cut of [3, 5]) {
    const way = scalar(0, 8, 0, 0);
    const clock = (rate: number): IAutoMovieStagedCurve => ({
      ...scalar(0, 1 / 8, 0, 0, cut / 8, rate, 0, 0),
      times: Float64Array.of(0, cut, 8),
    });
    const through = composeWay(way, clock(1 / 8), epoch, 1e-12);
    assert.ok(typeof through !== "number");
    assert.equal(through.error, 0);
    assert.deepEqual(through.curve.times, Float64Array.of(epoch, epoch + 4, epoch + 8));
    for (const offset of [0, 2, 4, 6, 8])
      assert.equal(evaluateStagedCurve(through.curve, epoch + offset)[0], offset);
    const stop = composeWay(way, clock(0), epoch, 1);
    assert.ok(typeof stop !== "number");
    assert.equal(stop.error, 1);
    assert.equal(evaluateStagedCurve(stop.curve, epoch + 6)[0], cut);
    assert.equal(typeof composeWay(way, clock(0), epoch, 0.5), "number");
  }
});
