import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareMeanOrbitalAnomaly } from "./prepareMeanOrbitalAnomaly";

describe("prepareMeanOrbitalAnomaly", () => {
  test("reads M = ν on a circle and Kepler's E − e sin E on an ellipse", () => {
    assert.ok(nclose(prepareMeanOrbitalAnomaly(0)(1.1), 1.1, 1e-15));
    const ecc: number = 0.5;
    const nu: number = Math.PI / 2;
    const e: number = Math.acos(ecc);
    assert.ok(nclose(prepareMeanOrbitalAnomaly(ecc)(nu), e - ecc * Math.sin(e), 1e-14));
  });

  test("reads e sinh F − F on a hyperbola with cosh F = (e + cos ν)/(1 + e cos ν)", () => {
    const ecc: number = 2;
    const nu: number = 1;
    const f: number = Math.acosh((ecc + Math.cos(nu)) / (1 + ecc * Math.cos(nu)));
    assert.ok(nclose(prepareMeanOrbitalAnomaly(ecc)(nu), ecc * Math.sinh(f) - f, 1e-13));
  });
});
