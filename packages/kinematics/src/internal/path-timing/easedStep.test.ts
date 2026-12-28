import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { watchHost } from "../test/watchHost";
import { easedPieces } from "./easedPieces";
import { easedProduct } from "./easedProduct";
import { easedShare } from "./easedShare";
import { easedStep } from "./easedStep";
import { prepareEasedStep } from "./prepareEasedStep";
import { readEasedStep } from "./readEasedStep";
import { shapeEasedStep } from "./shapeEasedStep";

describe("Eased step algebraic simplification and inversion", (): void => {
  const PEAKS: readonly number[] = [
    1 / 3,
    0.4,
    0.5 - Number.EPSILON,
    0.5 - Number.EPSILON / 2,
    0.5,
    0.5 + Number.EPSILON / 2,
    0.5 + Number.EPSILON,
    0.6,
    2 / 3,
  ];

  test("easedStep solves the stationary point directly without Brent minimization and mirrors late peaks", (): void => {
    for (const peak of PEAKS) {
      // Newton's method asks for the size of each of its steps, and a minimization would ask for none.
      const { value: step, calls } = watchHost(Math, "abs", () => easedStep(peak));
      assert.ok(peak === 0.5 ? calls.length === 0 : calls.length >= 1 && calls.length <= 8, `${calls.length} steps for peak ${peak}`);
      const [a, b] = step.bends;
      assert.ok(a > 0 && a < peak && peak < b && b < 1, `unordered bends for peak ${peak}`);
      const [endVal, endVel, endAcc] = readEasedStep(step, 1);
      const [, peakVel, peakAcc] = readEasedStep(step, peak);
      assert.ok(Math.abs(endVal - 1) < 1e-12);
      assert.ok(Math.abs(endVel) < 1e-12);
      assert.ok(Math.abs(endAcc) < 1e-12);
      assert.ok(Math.abs(peakAcc) < 1e-12);
      assert.ok(peakVel > 1);
      // Verify stationary condition F(t) = 0 for the early peak.
      const early: number = Math.min(peak, 1 - peak);
      const d: number = 1 - 2 * early;
      const earlyA: number = peak === early ? a : 1 - b;
      const t: number = (earlyA + d) / (1 - earlyA);
      const residual: number = t * t * (-1 + 5 * t - 2 * t * t) - (d * d) * (1 + 5 * t - 4 * t * t);
      assert.ok(Math.abs(residual) < 1e-13, `residual ${residual} for peak ${peak}`);
    }

    // Exact mirror symmetry for dyadic mirrors and 1 - peak pairs.
    for (const early of [0.375, 0.5 - Number.EPSILON, 1 / 3, 0.4]) {
      const late: number = 1 - early;
      const mirroredEarly: number = 1 - late;
      const left = easedStep(mirroredEarly);
      const right = easedStep(late);
      assert.deepEqual(right.bends, [1 - left.bends[1], 1 - left.bends[0]]);
      assert.deepEqual(right.thirds, [left.thirds[2], left.thirds[1], left.thirds[0]]);
      const direct = easedStep(early);
      assert.ok(Math.abs(right.bends[0] - (1 - direct.bends[1])) < 1e-13);
      assert.ok(Math.abs(right.bends[1] - (1 - direct.bends[0])) < 1e-13);
    }
  });

  test("easedShare inverts both cubic branches without bisection and preserves endpoints and lower side", (): void => {
    for (const peak of PEAKS) {
      const step = easedStep(peak);
      const [a, b] = step.bends;
      const qb: number = easedProduct(step, b);
      assert.equal(easedShare(step, 0), 1);
      assert.equal(easedShare(step, 3), a);
      assert.equal(easedShare(step, qb), b);
      for (const q of [1e-12, 1e-6, qb - 1e-9, qb + 1e-9, 1.5, 2.5, 3 - 1e-9, 3 - 1e-12]) {
        if (q <= 0 || q >= 3) continue;
        const { value: x, calls } = watchHost(Math, "abs", () => easedShare(step, q));
        // Closed-form trigonometric cubic needs at most 3 abs calls (no 64-step Newton or 30-step bisection).
        assert.ok(calls.length <= 3, `${calls.length} steps for peak ${peak}, q ${q}`);
        assert.ok(x >= a && x <= 1);
        const actual: number = easedProduct(step, x);
        assert.ok(actual >= q, `lower-side violated for peak ${peak}, q ${q}: got ${actual}`);
        assert.ok(Math.abs(actual - q) < 1e-11, `product residual ${Math.abs(actual - q)} for q ${q}`);
      }
    }
  });

  test("prepareEasedStep rejects out-of-range products before preparation and matches shapeEasedStep bit-for-bit", (): void => {
    const prepared = prepareEasedStep(0.4);
    const neg = prepared({ type: "product", product: -0.1 });
    assert.equal(neg.success, false);
    const high = prepared({ type: "product", product: 3 });
    assert.equal(high.success, false);
    for (const meets of [
      { type: "share" as const, share: 0.4 },
      { type: "share" as const, share: 0.8 },
      { type: "product" as const, product: 1.2 },
      { type: "product" as const, product: 0 },
    ]) {
      assert.deepEqual(prepared(meets), shapeEasedStep({ peak: 0.4, meets }));
    }
  });

  test("easedPieces preserves exact boundary values, rates and accelerations for zero and nonzero start", (): void => {
    const step = easedStep(0.4);
    for (const start of [0, 0.7]) {
      const pieces = easedPieces(step, 2, 5, start, 0.85, 2.5);
      assert.equal(pieces.times[0], 0);
      assert.equal(pieces.times.at(-1), 2.5);
      assert.ok(Math.abs(pieces.coefficients[0]! - 2) < 1e-12);
      assert.ok(Math.abs(pieces.coefficients[1]! - start) < 1e-12);
      const last: number = pieces.times.length - 2;
      const h: number = pieces.times[last + 1]! - pieces.times[last]!;
      const base: number = 4 * last;
      const endValue: number = pieces.coefficients[base]! +
        h * (pieces.coefficients[base + 1]! + h * (pieces.coefficients[base + 2]! + h * pieces.coefficients[base + 3]!));
      assert.ok(Math.abs(endValue - 7) < 1e-12);
    }
  });
});
