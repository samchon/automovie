import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { correctCurve } from "./correctCurve";
import { readKnot } from "./readKnot";

test("a correction beside a turn keeps the entering and leaving motion at the stated seconds", () => {
  const delay = 1 / 8589934592;
  const base: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3),
    coefficients: Float64Array.of(0, 0, 0, 0, 0, 128, 0, 0, 128, 0, 0, 0),
  };
  for (const sign of [-1, 1]) {
    const start = 1 + sign * delay;
    const end = 2 - sign * delay;
    const changed = correctCurve(base, {
      kind: "scalar", width: 1, times: Float64Array.of(start, end),
      coefficients: Float64Array.of(2, 0, 0, 0),
    }, { start, end });
    for (const second of [start, end]) {
      for (const side of ["left", "right"] as const) {
        const inside = second === start ? side === "right" : side === "left";
        assert.equal(readKnot(changed, second, side).value[0],
          readKnot(base, second, side).value[0]! + (inside ? 2 : 0));
      }
    }
  }
});

test("a correction in the middle of three cubics leaves every bit of the outer two", (): void => {
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3),
    coefficients: Float64Array.of(1, 0.1, -0.2, 0.1, 1, 1, -1, 0, 1, -1, 0.3, 0.7),
  };
  const changed = correctCurve(curve, {
    kind: "scalar", width: 1, times: Float64Array.of(1, 2), coefficients: Float64Array.of(0, 2, -2, 0),
  }, { start: 1, end: 2 });
  assert.deepEqual(changed.times, curve.times);
  assert.deepEqual(changed.coefficients.slice(0, 4), curve.coefficients.slice(0, 4));
  assert.deepEqual(changed.coefficients.slice(4, 8), Float64Array.of(1, 3, -3, 0));
  assert.deepEqual(changed.coefficients.slice(8), curve.coefficients.slice(8));
});

test("correcting one piece inside a 64-piece curve copies untouched outer pieces without per-piece searches", (): void => {
  const count = 64;
  const rawTimes = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const rawCoeffs = Float64Array.from({ length: 4 * count }, (_, i) => (i % 4 === 1 ? 1 : 0));
  let timeReads = 0;
  const times = new Proxy(rawTimes, {
    get(target, key) {
      if (typeof key === "string" && /^[0-9]+$/.test(key)) ++timeReads;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
  const curve: IAutoMovieStagedCurve = { kind: "scalar", width: 1, times, coefficients: rawCoeffs };
  const corr: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(30, 31), coefficients: Float64Array.of(0, 2, 0, 0),
  };
  const out = correctCurve(curve, corr, { start: 30, end: 31 });
  assert.equal(out.times.length, count + 1);
  assert.equal(out.coefficients[4 * 30 + 1], 3);
  assert.equal(out.coefficients[4 * 29 + 1], 1);
  assert.equal(out.coefficients[4 * 31 + 1], 1);
  // Direct block copy locates [30, 31] in O(log n) reads (<= 40);
  // coverTime + chainCurves + rewriteCurve scans all 64 pieces (> 120 reads).
  assert.ok(timeReads <= 40, `expected <= 40 time reads for local correction, got ${timeReads}`);
});
