import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHingedArmSpan } from "@automovie/interface";

import { prepareHingedSwivelBranchStops } from "./prepareHingedSwivelBranchStops";

// Two unit segments: the squared root-to-end distance is 2 + 2 cos(theta), 4 when straight.
const GEOMETRY: IAutoMovieHingedArmSpan.IGeometry = { hinge: { x: 1, y: 0, z: 0 }, k: 2, alpha: 2, beta: 0, span: 2, phase: 0 };
const SPAN: IAutoMovieHingedArmSpan.ISpan = { valid: true, geometry: GEOMETRY };

function distanceAt(theta: number): number {
  return Math.sqrt(2 + 2 * Math.cos(theta));
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `received ${actual}, expected ${expected}`);
}

describe("prepareHingedSwivelBranchStops", () => {
  test("has no stops for an invalid span, a span without geometry or a goal at the root", () => {
    assert.equal(prepareHingedSwivelBranchStops({ valid: false, geometry: GEOMETRY })(1, undefined), null);
    assert.equal(prepareHingedSwivelBranchStops({ valid: true, geometry: null })(1, undefined), null);
    assert.equal(prepareHingedSwivelBranchStops(SPAN)(2 ** -50, undefined), null);
    assert.equal(prepareHingedSwivelBranchStops(SPAN)(1e-9, undefined)!.length, 1);
  });

  test("gives both bends that reach a distance inside the span", () => {
    const stops = prepareHingedSwivelBranchStops(SPAN)(Math.SQRT2, undefined)!;
    assert.equal(stops.length, 2);
    near(stops[0]!.theta, Math.PI / 2);
    near(stops[1]!.theta, -Math.PI / 2);
    assert.deepEqual(stops.map((stop) => stop.shortfall), [0, 0]);
  });

  test("extends the chain straight with its shortfall for a distance beyond reach", () => {
    assert.deepEqual(prepareHingedSwivelBranchStops(SPAN)(3, undefined), [{ theta: 0, shortfall: 1 }]);
  });

  test("folds the chain fully with its shortfall for a distance inside the fold", () => {
    // 2.5 + 2 cos(theta) never falls below 0.5.
    const stops = prepareHingedSwivelBranchStops({ valid: true, geometry: { ...GEOMETRY, k: 2.5 } })(0.5, undefined)!;
    assert.equal(stops.length, 1);
    near(stops[0]!.theta, Math.PI);
    near(stops[0]!.shortfall, Math.sqrt(0.5) - 0.5);
  });

  test("clamps each bend into the hinge range and measures the miss it leaves", () => {
    const stops = prepareHingedSwivelBranchStops(SPAN)(Math.SQRT2, { min: 1, max: 2 })!;
    near(stops[0]!.theta, Math.PI / 2);
    assert.equal(stops[0]!.shortfall, 0);
    // The bend at -90 degrees clamps to the range's minimum, 1 radian.
    assert.equal(stops[1]!.theta, 1);
    near(stops[1]!.shortfall, Math.abs(distanceAt(1) - Math.SQRT2));
  });

  test("wraps a bend a turn toward the range's centre before clamping", () => {
    // -90 degrees lies a turn below the range about 270 degrees.
    const stops = prepareHingedSwivelBranchStops(SPAN)(Math.SQRT2, { min: Math.PI, max: 2 * Math.PI })!;
    near(stops[1]!.theta, 1.5 * Math.PI);
    assert.equal(stops[1]!.shortfall, 0);
  });
});
