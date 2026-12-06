import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareVerticalHopStance } from "./prepareVerticalHopStance";

describe("prepareVerticalHopStance", () => {
  const k: number = 400;
  const v: number = 2;
  const g: number = 9.81;
  const omega: number = Math.sqrt(k);
  const stance = prepareVerticalHopStance(k, v, g);
  // c(t) = g/k (1 - cos wt) + v/w sin wt.
  const c = (t: number): number => (g / k) * (1 - Math.cos(omega * t)) + (v / omega) * Math.sin(omega * t);
  test("takes off at the first return to zero compression", () => {
    assert.ok(Math.abs(c(stance.end)) < 1e-12);
    assert.ok(stance.end > 0 && stance.end < (2 * Math.PI) / omega);
  });
  test("compresses as the closed-form oscillation about the static deflection", () => {
    for (const t of [0.01, 0.05, stance.end / 2, stance.end - 0.01])
      assert.ok(Math.abs(stance.compressionAt(t, stance.end - t) - c(t)) < 1e-12);
    const deflection: number = g / k;
    assert.ok(Math.abs(stance.compression - (deflection + Math.hypot(deflection, v / omega))) < 1e-15);
  });
  test("reads the compression rate's opposite, symmetric about mid-stance", () => {
    const dc = (t: number): number => (g / omega) * Math.sin(omega * t) + v * Math.cos(omega * t);
    for (const t of [0.01, stance.end / 3])
      assert.ok(Math.abs(stance.velocityAt(t, stance.end - t) + dc(t)) < 1e-12);
    assert.ok(Math.abs(stance.velocityAt(stance.end / 2, stance.end / 2)) < 1e-15);
  });
});
