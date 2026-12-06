import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareHyperbolic } from "./prepareHyperbolic";

describe("prepareHyperbolic", () => {
  test("solves e sinh F − F = M within poliastro's step bound", () => {
    for (const ecc of [1.1, 2, 5])
      for (const mean of [-10, -0.2, 0, 0.5, 30]) {
        const f: number = prepareHyperbolic(ecc)(mean);
        assert.ok(nclose(ecc * Math.sinh(f) - f, mean, 1e-9 * Math.max(1, Math.abs(mean))), `e=${ecc} M=${mean}`);
      }
  });

  test("keeps zero at periapsis and odd symmetry", () => {
    assert.equal(prepareHyperbolic(1.5)(0), 0);
    assert.equal(prepareHyperbolic(1.5)(-2), -prepareHyperbolic(1.5)(2));
  });
});
