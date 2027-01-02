import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { cubicRange } from "./cubicRange";
import { cubicTravel } from "./cubicTravel";
import { curveKnotSecond } from "./curveKnotSecond";
import { locateCurvePass } from "./locateCurvePass";
import { locateCurvePiece } from "./locateCurvePiece";
import { readStagedCurve } from "./readStagedCurve";

test("a single pass needs no total period when both local spans are finite", () => {
  const length = powerOfTwo(1023);
  const times = Float64Array.of(-length, 0, length);
  // Neither local span overflows. Only repeating this clock needs their sum.
  assert.deepEqual(locateCurvePiece(times, 0, "right"), { piece: 1, pass: 0, seconds: 0, outside: false });
  assert.deepEqual(locateCurvePiece(times, 0, "left"), { piece: 0, pass: 0, seconds: length, outside: false });
  assert.throws(() => locateCurvePiece(times, 0, "right", 2), /representable positive period/);
});

test("shifted knots retain both sides when the first two starts round together", () => {
  const span = Number.MAX_SAFE_INTEGER + 1;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, span),
    coefficients: Float64Array.of(3, 0, 0, 0, 5, 2, 0, 0, 9, 0, 0, 0),
    repeats: { count: 2, rise: Float64Array.of(10) }, terminal: Float64Array.of(21),
  };
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  // At 2^53 the spacing is two. The one-second knot rounds back to the pass start.
  for (const [second, side, piece, pass, local, outside, position, speed] of [
    [span, "right", 1, 1, 0, false, 15, 2],
    [span + 2, "left", 1, 1, 2, false, 19, 2],
    [span + 2, "right", 2, 1, 0, false, 19, 0],
    [2 * span, "right", 2, 1, span - 2, true, 31, 0],
    [2 * span, "left", 2, 1, span - 2, false, 19, 0],
    [span, "left", 2, 0, span - 2, false, 9, 0],
    [span, "right", 1, 1, 0, false, 15, 2],
  ] as const) {
    assert.deepEqual(locateCurvePiece(curve.times, second, side, 2), { piece, pass, seconds: local, outside });
    readStagedCurve(curve, second, side, value, rate);
    assert.deepEqual([value[0], rate[0]], [position, speed]);
  }
});

test("a staged read shares both endpoints across the binary search", () => {
  for (const count of [16, 32]) {
    const indices: number[] = [];
    const times = new Proxy(Float64Array.from({ length: count + 1 }, (_, i) => i), {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/.test(key)) indices.push(Number(key));
        return Reflect.get(target, key, target);
      },
    });
    const coefficients = Float64Array.from({ length: 4 * count }, (_, i) =>
      i % 4 === 0 ? i / 4 : i % 4 === 1 ? 1 : 0);
    const values = new Float64Array(1);
    const limit = 2 + (31 - Math.clz32(count));
    for (const second of [count - 0.5, 0.5]) {
      indices.length = 0;
      readStagedCurve({ kind: "scalar", width: 1, times, coefficients }, second, "right", values);
      assert.equal(values[0], second);
      assert.ok(indices.length <= limit);
      const shifted: number = count + second;
      indices.length = 0;
      assert.equal(locateCurvePass(times, shifted, "right", 2), 1);
      assert.deepEqual(indices, [0, count]);
      indices.length = 0;
      readStagedCurve({
        kind: "scalar", width: 1, times, coefficients,
        repeats: { count: 2, rise: Float64Array.of(count) },
      }, shifted, "right", values);
      assert.equal(values[0], shifted);
      assert.ok(indices.length <= limit);
      const shared: number[] = indices.slice();
      // Pass zero needs only the middle knot. On pass one an independent
      // knot lookup reads both ends again for every comparison.
      for (const pass of [0, 1]) {
        indices.length = 0;
        let low: number = 0;
        let high: number = count;
        while (high - low > 1) {
          const middle: number = (low + high) / 2;
          if (curveKnotSecond(times, middle, pass) <= second + pass * count) low = middle;
          else high = middle;
        }
        assert.equal(low, Math.floor(second));
        if (pass === 0) {
          assert.equal(indices.length, limit - 2);
          assert.deepEqual(shared, [0, count, ...indices]);
        } else {
          assert.ok(indices.length > limit);
          assert.equal(indices.length, 3 * (limit - 2));
        }
      }
    }
  }
});

test("the two sides of a repeated knot use their own polynomial, rise and rate", () => {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(1, 2, 4),
    coefficients: Float64Array.of(0, 2, 0, 0, 2, 3, 0, 0),
    repeats: { count: 3, rise: Float64Array.of(8) },
  };
  const values = new Float64Array(1), rates = new Float64Array(1);
  for (const [second, value, left, right, a, b] of [
    [1, 0, 0, 2, 0, 0], [2, 2, 2, 3, 0, 0], [4, 8, 3, 2, 0, 1],
    [5, 10, 2, 3, 1, 1], [7, 16, 3, 2, 1, 2], [10, 24, 3, 0, 2, 2],
  ] as const) {
    for (const side of ["left", "right"] as const) {
      assert.equal(locateCurvePiece(curve.times, second, side, 3).pass, side === "left" ? a : b);
      readStagedCurve(curve, second, side, values, rates);
      assert.deepEqual([values[0], rates[0]], [value, side === "left" ? left : right]);
    }
  }
});

test("locateCurvePiece rejects out-of-range queries before searching passes (NM18)", () => {
  const raw = Float64Array.of(1, 2, 4);
  let indexReads: number = 0;
  const times = new Proxy(raw, {
    get(target, prop) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) indexReads += 1;
      return Reflect.get(target, prop, target);
    },
  });
  const before = locateCurvePiece(times, 0, "left", 1000);
  assert.deepEqual(before, { piece: 0, pass: 0, seconds: 0, outside: true });
  // Only needs times[0] before returning outside=true; never calls locateCurvePass.
  assert.ok(indexReads <= 1, `expected <= 1 index read before firstTime, got ${indexReads}`);

  indexReads = 0;
  const after = locateCurvePiece(times, 1e6, "right", 1000);
  assert.deepEqual(after, { piece: 1, pass: 999, seconds: 2, outside: true });
  // Needs times[0], curveKnotSecond(last) (3 reads), and times[last]/times[last-1] (2 reads), no pass search (11+ before).
  assert.ok(indexReads <= 6, `expected <= 6 index reads after lastTime, got ${indexReads}`);
});

test("cubicTravel reads each coefficient once and matches cubicRange extrema", () => {
  const raw = Float64Array.of(0, -3, 0, 1);
  let reads: number = 0;
  const coeffs = new Proxy(raw, {
    get(target, prop) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) reads += 1;
      return Reflect.get(target, prop, target);
    },
  });
  const travel: number = cubicTravel(coeffs, 0, -2, 2);
  assert.ok(Math.abs(travel - 12) <= 1e-12);
  assert.ok(reads <= 4, `expected <= 4 coefficient reads in cubicTravel, got ${reads}`);
  const range = cubicRange(raw, 0, -1.5, 1.5, 0);
  assert.ok(Math.abs(range.least - -2) <= 1e-12 && Math.abs(range.greatest - 2) <= 1e-12);
});

test("cubicRange keeps interior turns and first ties for linear derivatives and stationary starts", () => {
  // t³ - 3t² has derivative 3t(t - 2), with a minimum rate at t = 1.
  const cubic = Float64Array.of(99, 0, 0, -3, 1);
  assert.deepEqual(cubicRange(cubic, 1, 0, 3), {
    least: -4, leastAt: 2, greatest: 0, greatestAt: 0,
  });
  assert.deepEqual(cubicRange(cubic, 1, 0, 3, 1), {
    least: -3, leastAt: 1, greatest: 9, greatestAt: 3,
  });
  // On [-1, 2], t³ - 3t starts stationary and returns to its first maximum.
  assert.deepEqual(cubicRange(Float64Array.of(0, -3, 0, 1), 0, -1, 2), {
    least: -2, leastAt: 1, greatest: 2, greatestAt: -1,
  });
  // 4 - (t - 2)² peaks inside [1, 3] and at the right endpoint of [1, 2].
  const parabola = Float64Array.of(0, 4, -1, 0);
  for (const end of [2, 3])
    assert.deepEqual(cubicRange(parabola, 0, 1, end), {
      least: 3, leastAt: 1, greatest: 4, greatestAt: 2,
    });
  assert.deepEqual(cubicRange(Float64Array.of(5, 2, 0, 0), 0, 1, 4, 1), {
    least: 2, leastAt: 1, greatest: 2, greatestAt: 1,
  });
});

test("a pass number advances at either side of the last safe boundary", () => {
  const count = Number.MAX_SAFE_INTEGER;
  const times = Float64Array.of(0, 1);
  assert.equal(locateCurvePass(times, count - 1, "left", count), count - 2);
  assert.equal(locateCurvePass(times, count - 1, "right", count), count - 1);
  // The next representable integer beyond the safe range can have neither neighbour.
  const stuck = 2 * (count + 1);
  assert.equal(stuck + 1, stuck);
  assert.equal(stuck - 1, stuck);
  for (const invalid of [0, 1.5, count + 1])
    assert.throws(() => locateCurvePass(times, 0, "left", invalid), RangeError);
});

test("coincident rounded starts still select the first left and last right pass", () => {
  // The spacing doubles at 2. Half steps there round to the even endpoint.
  const step = Number.EPSILON;
  const times = Float64Array.of(1, 1 + step);
  const first = 1 / step;
  assert.equal(locateCurvePass(times, 2, "left", Number.MAX_SAFE_INTEGER), first - 1);
  assert.equal(locateCurvePass(times, 2, "right", Number.MAX_SAFE_INTEGER), first + 1);
});
