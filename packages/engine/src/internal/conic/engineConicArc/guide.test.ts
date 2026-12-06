import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { guide } from "./guide";

// The ellipse x^2/a^2 + y^2/b^2 = 1 in polar form, with its first and second phase derivatives.
function ellipse(a: number, b: number, phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([a, 0, 0], [b, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}
function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}
const E: number = Math.SQRT2 - 1;
// The rational quadratic from (a, 0) through (a, b) to (0, b), written by hand.
function at(a: number, b: number, w: number, t: number): [number, number] {
  const s: number = 1 - t;
  const D: number = s * s + 2 * w * t * s + t * t;
  return [(a * (s * s + 2 * w * t * s)) / D, (b * (2 * w * t * s + t * t)) / D];
}

test("reads both ends as the ellipse's polar jets r = a, r'' = a - a^3 / b^2", (): void => {
  const first = guide(3, 2, E, 0, 1);
  assert.equal(first.angle, 1);
  assert.equal(first.value, 3);
  assert.equal(first.slope, 0);
  near(first.curvature, 3 - 27 / 4, 1e-14, "first");
  const last = guide(3, 2, E, 1, 1);
  near(last.angle, 1 + Math.PI / 2, 1e-15, "last angle");
  assert.equal(last.value, 2);
  near(last.curvature, 2 - 8 / 9, 1e-14, "last");
});

test("reads interior points as the ellipse's polar jet", (): void => {
  for (const t of [0.2, 0.5, 0.8]) {
    const [x, y] = at(3, 2, Math.SQRT1_2, t);
    const phi: number = Math.atan2(y, x);
    const value = guide(3, 2, E, t);
    const [r, r1, r2] = ellipse(3, 2, phi);
    near(value.angle, phi, 1e-15, `angle ${t}`);
    near(value.value, r, 1e-14, `value ${t}`);
    near(value.slope, r1, 1e-12, `slope ${t}`);
    near(value.curvature, r2, 1e-11, `curvature ${t}`);
  }
});
