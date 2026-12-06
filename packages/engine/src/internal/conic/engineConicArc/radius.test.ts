import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { radius } from "./radius";

// The ellipse x^2/a^2 + y^2/b^2 = 1 in polar form, with its first and second phase derivatives.
function ellipse(a: number, b: number, phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([a, 0, 0], [b, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}
function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}
const E: number = Math.SQRT2 - 1;

test("reads the ellipse's polar jet and throws outside the quarter", (): void => {
  for (const phi of [0, 0.6, 1.2]) {
    const jet = radius(3, 2, E, phi);
    const [r, r1, r2] = ellipse(3, 2, phi);
    near(jet[0], r, 1e-14, `r ${phi}`);
    near(jet[1], r1, 1e-12, `r' ${phi}`);
    near(jet[2], r2, 1e-11, `r'' ${phi}`);
  }
  assert.throws((): unknown => radius(3, 2, E, -0.5), /phase -0.5 lies outside/);
});
