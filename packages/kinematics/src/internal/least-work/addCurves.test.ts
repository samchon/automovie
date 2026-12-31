import { nclose, ulps } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addCurves } from "./addCurves";
import { curveStretch } from "./curveStretch";
import { foldCurve } from "./foldCurve";
import { followSum } from "./followSum";
import { jumpFaults } from "./jumpFaults";
import { readKnot } from "./readKnot";

test("a repeated bend survives wherever the clock can still represent it", () => {
  const at = Number.EPSILON / 4;
  const repeated: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, at, 1),
    coefficients: Float64Array.of(1, 0, 0, 0, 2, 0, 0, 0),
    repeats: { count: 2, rise: Float64Array.of(3) },
  };
  const sum = addCurves(repeated, {
    kind: "scalar", width: 1, times: Float64Array.of(0, 2), coefficients: new Float64Array(4),
  });
  assert.deepEqual(sum.times, Float64Array.of(0, at, 1, 2));
  for (const second of [at, 1])
    for (const side of ["left", "right"] as const)
      assert.deepEqual(readKnot(sum, second, side), readKnot(repeated, second, side));
});

test.each([1 / 8589934592, Number.EPSILON])("a step %g seconds after a bend keeps its own side", (delay) => {
  const at = 1 + delay;
  const bend: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 128, 0, 0),
  };
  const step: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, at, 2),
    coefficients: Float64Array.of(0, 0, 0, 0, 2, 0, 0, 0),
  };
  for (const sum of [addCurves(bend, step), addCurves(step, bend), followSum([bend, step], [1, 1], 0)]) {
    assert.deepEqual(sum.times, Float64Array.of(0, 1, at, 2));
    assert.equal(readKnot(sum, 1, "right").value[0], 0);
    assert.equal(readKnot(sum, at, "left").value[0], 128 * delay);
    assert.equal(readKnot(sum, at, "right").value[0], 2 + 128 * delay);
  }
});

test.each([1 / 8589934592, Number.EPSILON])("a moving interval of %g seconds between two bends keeps its travel", (delay) => {
  const start: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 128, 0, 0),
  };
  const stop: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1 + delay, 2),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, -128, 0, 0),
  };
  const sum = addCurves(start, stop);
  for (const side of ["left", "right"] as const)
    assert.equal(readKnot(sum, 1 + delay, side).value[0], 128 * delay);
  assert.equal(readKnot(sum, 2, "left").value[0], 128 * delay);
});

test.each([8, 16])("%i independent corrections cancel without adding a moving seam", (count) => {
  const curve = (times: number[], values: number[]): IAutoMovieStagedCurve => ({
    kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(values),
  });
  // A continuous cubic and a unit excursion, each on independent two-second
  // intervals. The second half of the excursion can also carry a true step.
  let retained = 0;
  for (let i = 0; i < count; ++i) {
    const t = 2 * i;
    const base = curve([t, t + 2], [1, 25 / 19, -0.3684210526315791, 0.10526315789473695]);
    const excursion = (middle: number) => curve([t, t + 1, t + 2], [0, 0, 3, -2, middle, 0, -3, 2]);
    const added = addCurves(base, excursion(1));
    const inverse = curve([t, t + 1, t + 2], [0, 0, -3, 2, -1, 0, 3, -2]);
    const restored = foldCurve(addCurves(added, inverse));
    assert.ok(!(restored instanceof Float64Array));
    retained += restored.times.length - 2;
    const step = 1 + 2 * Number.EPSILON;
    const jumped = addCurves(base, excursion(step));
    const expected = AutoMovieGeometryCubicPieceOperations.cubicValue(base.coefficients, 0, 1) + step;
    assert.equal(jumped.coefficients[4], expected);
    assert.notEqual(jumped.coefficients[4], added.coefficients[4]);
  }
  assert.equal(retained, 0);
});

test("a sum of two stopping cubics has their incoming rate even when one starts later", (): void => {
  // Two independent slides on [2, 3] and [2.75, 3]. Both have zero terminal
  // velocity, followed by a separate stroke. Negating both reverses the stroke.
  const observe = (scale: number, start: number, binary: boolean) => {
    const piece = (time: number, values: readonly number[], step: number): IAutoMovieStagedCurve => ({
      kind: "scalar", width: 1,
      times: Float64Array.of(start + time, start + 1, start + 2),
      coefficients: Float64Array.from([...values, 0, step, 0, 0], (v) => v * scale),
    });
    const first = piece(0, binary ? [0.5, 0, -1.5, 1] : [0.35, 0, -1.0499999999999998, 0.7], 2);
    const second = piece(0.75, binary
      ? [0.03125, -0.125, -0.5, 2]
      : [0.020312500000000108, -0.05625000000000002, -0.525000000000005, 1.7000000000000135], -0.5);
    const end = start + 1;
    const rate = (curve: IAutoMovieStagedCurve, side: "left" | "right"): number => {
      const velocity = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, end, side, new Float64Array(1), velocity);
      return velocity[0]!;
    };
    const incoming = [rate(first, "left"), rate(second, "left")];
    const split = curveStretch(first, { start: start + 0.75, end })!;
    const rebased = AutoMovieGeometryCubicPieceOperations.cubicRate(split.coefficients, 0, split.seconds);
    const sum = addCurves(first, second);
    const reversed = addCurves(second, first);
    assert.deepEqual(sum, reversed);
    return { scale, start, binary, incoming, rebased, final: rate(sum, "left"),
      outgoing: rate(sum, "right"), piece: [...sum.coefficients.slice(4, 8)] };
  };
  const rows = [1, -1, 2, -2].flatMap((scale) => [0, 2].flatMap((start) =>
    [true, false].map((binary) => observe(scale, start, binary))));
  const detail: string = JSON.stringify(rows);
  for (const { scale, incoming, outgoing, final } of rows) {
    assert.ok(incoming.every((v) => v === 0), detail);
    assert.equal(outgoing, 1.5 * scale, detail);
    assert.equal(final, incoming[0]! + incoming[1]!, detail);
  }
});

test("a shared stop preserves the displacement and acceleration of the sum and leaves moving axes alone", (): void => {
  const drift = Number.EPSILON / 16;
  const place = (start: number, x: number[], y: number[], z: number[]): IAutoMovieStagedCurve => ({
    kind: "place", width: 3, times: Float64Array.of(start, 1),
    coefficients: Float64Array.from([...x, ...y, ...z]),
  });
  const a = place(0, [0.35, 0, -1.0499999999999998, 0.7], [0, drift, 0, 0], [0, 1, -1, 0]);
  const b = place(0.75, [0.020312500000000108, -0.05625000000000002, -0.525000000000005, 1.7000000000000135],
    [0, 0, 0, 0], [1, 0, 0, 0]);
  const { coefficients } = addCurves(a, b);
  const start = 12;
  assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, start, 0), AutoMovieGeometryCubicPieceOperations.cubicRate(a.coefficients, 0, 0.75) + b.coefficients[1]!);
  assert.equal(AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, start, 0.25), 0);
  // The other axes are a constant drift and t(1-t) translated by one.
  assert.deepEqual([...coefficients.slice(start + 4)], [0.75 * drift, drift, 0, 0, 1.1875, -0.5, -1, 0]);
  for (const t of [0, 0.0625, 0.125, 0.1875, 0.25]) {
    // Compare the two separate motions with the joined one. Each cubic evaluation
    // takes at most six roundings. The initial shift and addition round once more.
    for (const read of [AutoMovieGeometryCubicPieceOperations.cubicValue, AutoMovieGeometryCubicPieceOperations.cubicRate, AutoMovieGeometryCubicPieceOperations.cubicAcceleration]) {
      const left = read(a.coefficients, 0, 0.75 + t);
      const right = read(b.coefficients, 0, t);
      const expected = left + right;
      const actual = read(coefficients, start, t);
      const magnitude = read === AutoMovieGeometryCubicPieceOperations.cubicAcceleration ? 6 * 0.7 : read === AutoMovieGeometryCubicPieceOperations.cubicRate ? 3 * 0.7 : 1.05;
      assert.ok(nclose(actual, expected, ulps(magnitude, 3 * 6 + 2)), JSON.stringify({ t, actual, expected }));
    }
  }
});

test("the same two slides distinguish a real velocity jump from endpoint rounding", (): void => {
  const interval = { start: 2.75, end: 4 };
  const duration = 3 - interval.start;
  for (const scale of [1, -1, 2, -2]) {
    const slide = (start: number, values: number[]): IAutoMovieStagedCurve => ({
      kind: "scalar", width: 1, times: Float64Array.of(start, 3),
      coefficients: Float64Array.from(values, (value) => scale * value),
    });
    const a = slide(2, [0.35, 0, -1.0499999999999998, 0.7]);
    const b = slide(2.75, [0.020312500000000108, -0.05625000000000002, -0.525000000000005, 1.7000000000000135]);
    const segment = (curve: IAutoMovieStagedCurve) => curveStretch(curve, { start: interval.start, end: 3 })!.coefficients;
    const raw = segment(a).map((value, i) => value + b.coefficients[i]!);
    const joined = segment(addCurves(a, b));
    const separate = (read: typeof AutoMovieGeometryCubicPieceOperations.cubicValue, t: number) =>
      read(a.coefficients, 0, 0.75 + t) + read(b.coefficients, 0, t);
    const hermite = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.writeCubicPiece(hermite, 0, duration,
      separate(AutoMovieGeometryCubicPieceOperations.cubicValue, 0), separate(AutoMovieGeometryCubicPieceOperations.cubicRate, 0),
      separate(AutoMovieGeometryCubicPieceOperations.cubicValue, duration), separate(AutoMovieGeometryCubicPieceOperations.cubicRate, duration));
    for (const [method, piece] of Object.entries({ raw, joined, hermite })) {
      const jumps = (after: number) => jumpFaults([{
        body: 0, holder: -1, interval, place: null, attitude: null, still: new Float64Array(1),
        coordinates: [{
          kind: "scalar", width: 1, times: Float64Array.of(interval.start, 3, interval.end),
          coefficients: Float64Array.of(...piece, 0, after, 0, 0),
        }],
      }], {
        read: (one) => one.coordinates[0]!, held: false, unit: "m/s",
        tolerance: TRIAL_SETTING.tolerance.distance, near: TRIAL_SETTING.tolerance.time,
      }, interval, () => false).faults;
      const stopped = jumps(0);
      const moving = jumps(1.5 * scale);
      const errors = [AutoMovieGeometryCubicPieceOperations.cubicValue, AutoMovieGeometryCubicPieceOperations.cubicRate, AutoMovieGeometryCubicPieceOperations.cubicAcceleration].map((read) => {
        let maximum = 0;
        let change = 0;
        for (let i = 0; i <= 100; ++i) {
          const t = duration * i / 100;
          const value = read(piece, 0, t);
          maximum = Math.max(maximum, Math.abs(value - separate(read, t)));
          change = Math.max(change, Math.abs(value - read(raw, 0, t)));
        }
        return { maximum, change };
      });
      const detail: string = JSON.stringify({
        scale,
        method,
        rate: AutoMovieGeometryCubicPieceOperations.cubicRate(piece, 0, duration),
        end: AutoMovieGeometryCubicPieceOperations.cubicValue(piece, 0, duration),
        acceleration: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(piece, 0, duration),
        errors,
        jumps: [stopped.length, moving.length],
      });
      assert.deepEqual(stopped, [], detail);
      assert.deepEqual(moving.map(({ worst }) => worst), [3], detail);
    }
  }
});

test("same-instant knots differing by rounding merge without sliver pieces and in linear piece reads", (): void => {
  // Reproduces Carrying "carry covers stated arrival": 1.3 vs 1.3000000000000003 s.
  const drift: number = 1.3000000000000003;
  assert.ok(drift > 1.3);
  const a: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1,
    times: Float64Array.of(0, 1.3, 2),
    coefficients: Float64Array.of(0, 1, 0, 0, 1.3, -1, 0, 0),
  };
  const b: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1,
    times: Float64Array.of(0, drift, 2),
    coefficients: Float64Array.of(0, 2, 0, 0, 2 * drift, 0.5, 0, 0),
  };
  const sum = addCurves(a, b);
  // Must unify 1.3 and 1.3000000000000003 into a single knot 1.3 with 2 pieces, not 3!
  assert.equal(sum.times.length, 3, `expected 3 knots (no sliver), got ${[...sum.times]}`);
  assert.equal(sum.times[1], 1.3);
  // Piece 1 starts at 1.3 with sum of both outgoing rates (-1 + 0.5 = -0.5).
  assert.ok(Math.abs(AutoMovieGeometryCubicPieceOperations.cubicRate(sum.coefficients, 4, 0) - (-0.5)) < 1e-12);

  // Linear merge work-count guard on 32 aligned pieces.
  const pieces = 32;
  const rawTimes = Float64Array.from({ length: pieces + 1 }, (_, i) => i);
  let timeReads = 0;
  const watchedTimes = new Proxy(rawTimes, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++timeReads;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const longA: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: watchedTimes,
    coefficients: Float64Array.from({ length: 4 * pieces }, (_, i) => (i % 4 === 1 ? 1 : 0)),
  };
  const longB: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: rawTimes,
    coefficients: Float64Array.from({ length: 4 * pieces }, (_, i) => (i % 4 === 1 ? 2 : 0)),
  };
  const merged = addCurves(longA, longB);
  assert.equal(merged.times.length, pieces + 1);
  // Linear cursor reads each knot O(1) times (<= 6 * pieces); per-piece binary search reads > 12 * pieces.
  assert.ok(timeReads <= 6 * pieces, `expected <= ${6 * pieces} time reads for linear merge, got ${timeReads}`);
});
