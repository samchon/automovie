import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadVaultVaultPower } from "./humanHeadVaultVaultPower";

/** Ramanujan's second approximation of an ellipse's perimeter. */
function ellipse(a: number, b: number): number {
  const h: number = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

test("Vault power of an ellipse's perimeter is two", () => {
  const p: number = humanHeadVaultVaultPower(190, 150, ellipse(95, 75));
  assert.ok(Math.abs(p - 2) < 5e-3);
});

test("Vault power of a rectangle-bound tape approaches the square super-ellipse", () => {
  // As the exponent grows the outline tends to its bounding rectangle, so a
  // longer tape needs a larger exponent.
  const two: number = humanHeadVaultVaultPower(190, 150, ellipse(95, 75));
  const longer: number = humanHeadVaultVaultPower(190, 150, ellipse(95, 75) + 20);
  assert.ok(longer > two);
});

test("Vault power is held inside its bracket for unattainable tapes", () => {
  assert.ok(Math.abs(humanHeadVaultVaultPower(190, 150, 100) - 1.6) < 1e-9);
  assert.ok(Math.abs(humanHeadVaultVaultPower(190, 150, 2 * (190 + 150)) - 6) < 1e-9);
});
