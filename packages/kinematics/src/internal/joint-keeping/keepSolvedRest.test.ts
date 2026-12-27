import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { keepSolvedRest } from "./keepSolvedRest";
import { roundedArrival } from "./roundedArrival";

test("a rounded rest begins at the solved stop only on the incoming side of its knot", () => {
  for (const sign of [1, -1]) {
    const end = -5 * sign;
    const read = end + sign * 2 ** -47;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 0.5, 0.8),
      coefficients: Float64Array.of(-20 * sign, 0, 180 * sign, -240 * sign + sign * 2 ** -44,
        end, 0, 0, 0),
    };
    assert.ok(roundedArrival(curve, 0.5, read, end, sign > 0));
    assert.ok(!roundedArrival(curve, 0.5, read, end, sign < 0));
    assert.ok(!roundedArrival(curve, 0.5, read, end - sign, sign > 0));
    assert.ok(!roundedArrival(curve, 0.8, read, end, sign > 0));
    assert.ok(!roundedArrival(curve, 0.25, read, end, sign > 0));
  }
});

test("a rounded rest at a stop keeps a real departure on a short interval", () => {
  const h = 2 ** -50;
  for (const sign of [1, -1]) {
    const end = -5 * sign;
    const start = end + sign * h;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 1 + h),
      coefficients: Float64Array.of(-20 * sign, 0, 45 * sign, -30 * sign, start, 0, -3 * sign / h, 2 * sign / (h * h)),
    };
    const kept = keepSolvedRest(curve, 1, end, sign > 0);
    assert.deepEqual(kept.coefficients.slice(4), Float64Array.of(end, 0, 0, 0));
    assert.equal(curve.coefficients[4], start);
    const moving = { ...curve, coefficients: curve.coefficients.slice() };
    moving.coefficients.set([start, -2 * sign, sign / h, 0], 4);
    assert.equal(keepSolvedRest(moving, 1, end, sign > 0), moving);
    assert.equal(keepSolvedRest(curve, 1, end, sign < 0), curve);
  }
});
