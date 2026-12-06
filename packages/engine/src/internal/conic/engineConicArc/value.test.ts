import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { ConstructionConicFieldOracle } from "../../../../../../tooling/test-runner/src/support/engine/construction/ConstructionConicFieldOracle";
import { value } from "./value";

// The ellipse x^2/a^2 + y^2/b^2 = 1 in polar form, with its first and second phase derivatives.
function ellipse(a: number, b: number, phi: number): [number, number, number] {
  const jet = ConstructionConicFieldOracle.ellipse([a, 0, 0], [b, 0, 0], phi);
  return [jet[0], jet[2], jet[5]];
}
function near(actual: number, expected: number, tolerance: number, label: string): void {
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${label}: ${actual} vs ${expected}`);
}
const E: number = Math.SQRT2 - 1;

test("reads the ellipse radius, exactly the extent at the first end", (): void => {
  assert.equal(value(3, 2, E, 0), 3);
  for (const phi of [0.3, 0.9, Math.PI / 2]) near(value(3, 2, E, phi), ellipse(3, 2, phi)[0], 1e-14, `${phi}`);
});

test("throws outside the quarter", (): void => {
  assert.throws((): unknown => value(3, 2, E, 1.6), /lies outside its quarter/);
});
