import { assert, test } from "../../../../../../test/src/support/unit";
import { humanTrunkSolveJet } from "./humanTrunkSolveJet";

test("Trunk solve jet is exact for a quadratic", () => {
  const jet = humanTrunkSolveJet((z: number): number => 3 + 2 * z - 0.5 * z * z);
  const [value, slope, curvature] = jet(4);
  assert.equal(value, 3);
  assert.ok(Math.abs(slope - -2) < 1e-12);
  assert.ok(Math.abs(curvature - -1) < 1e-9);
});

test("Trunk solve jet approximates a smooth function's derivatives to second order", () => {
  const jet = humanTrunkSolveJet(Math.sin);
  const z: number = 0.7;
  const [value, slope, curvature] = jet(z);
  assert.equal(value, Math.sin(z));
  // Central differences over h = 0.05 err by about h^2 / 6 and h^2 / 12.
  assert.ok(Math.abs(slope - Math.cos(z)) < 0.05 ** 2 / 6);
  assert.ok(Math.abs(curvature + Math.sin(z)) < 0.05 ** 2 / 12 + 1e-9);
});
