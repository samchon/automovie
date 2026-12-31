import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { easedWay } from "./easedWay";

// For the centred rest-to-rest step, 8b² - 7b + 1 = 0 and b < 1/2.
const BEND: number = (7 - Math.sqrt(17)) / 16;

test("zero entry speed leaves just the three cubics of the eased step", (): void => {
  for (const distance of [30, 31, -30, -31])
    for (const rate of [null, [0], [-0]]) {
      const result = easedWay("scalar", [
        { second: 0, value: [0], rate },
        { second: 1, value: [distance], rate: null },
      ], { type: "eased" }, [0], []);
      assert.ok(result);
      const curve = result.way;
      assert.ok(curve);
      assert.deepEqual(curve.times, Float64Array.of(0, BEND, 1 - BEND, 1));
      assert.equal(curve.coefficients[1], rate?.[0] ?? 0);
      // Opening rest-to-rest piece must have exact zero curvature so Sturm level checks see no negative ULP dip.
      assert.equal(curve.coefficients[2], 0);
      const piece0 = AutoMovieGeometryCubicPieceOperations.cubicRange(curve.coefficients, 0, 0, BEND);
      const sign: number = Math.sign(distance);
      assert.ok(sign > 0 ? piece0.least >= 0 : piece0.greatest <= 0);
      assert.equal(result.end.second, 1);
      assert.deepEqual(result.end.value, [distance]);
      assert.ok(result.end.rate[0] === 0);
      assert.ok(sign * evaluateStagedCurve(curve, 0.25, 2)[0]! > 0);
      assert.ok(sign * evaluateStagedCurve(curve, 0.75, 2)[0]! < 0);
    }
});

test("mixed entry speeds keep the half-time change of jerk on the moving axis", (): void => {
  for (const speed of [-6, 6]) {
    const result = easedWay("place", [
      { second: 0, value: [0, 0, 0], rate: null },
      { second: 1, value: [30, speed / 2, 0], rate: null },
    ], { type: "eased" }, [0, speed, 0], []);
    const curve = result?.way;
    assert.ok(curve);
    assert.deepEqual(curve.times, Float64Array.of(0, BEND, 0.5, 1 - BEND, 1));
    assert.equal(evaluateStagedCurve(curve, 0.5)[1], speed * (0.5 - 1 / 12));
    assert.equal(evaluateStagedCurve(curve, 0.5, 1)[1], speed / 2);
    assert.ok(curve.coefficients[12 + 7]! * speed < 0);
    assert.ok(curve.coefficients[24 + 7]! * speed > 0);
  }
});

test("easedWay emits exact zero-curvature opening pieces across asymmetric peaks and trailing shares", (): void => {
  for (const peak of [0.35, 0.5, 0.65]) {
    const partial = easedWay("scalar", [
      { second: 0, value: [0], rate: null },
      { second: 2, value: [30], rate: null },
    ], { type: "eased", peak, passes: 0.5 }, [0], []);
    assert.ok(partial?.way);
    const curve = partial.way;
    assert.equal(curve.coefficients[0], 0);
    assert.equal(curve.coefficients[1], 0);
    assert.equal(curve.coefficients[2], 0);
    assert.ok(curve.coefficients[3]! > 0);
    assert.equal(partial.end.second, 4);
    assert.equal(partial.end.rate[0], 0);
    // Value at the key second (t = 2) equals 30 within floating-point rounding and ends smoothly at rest.
    assert.ok(Math.abs(evaluateStagedCurve(curve, 2)[0]! - 30) <= 1e-12);
    assert.ok(Math.abs(evaluateStagedCurve(curve, 4, 1)[0]!) <= 1e-12);
  }
});
