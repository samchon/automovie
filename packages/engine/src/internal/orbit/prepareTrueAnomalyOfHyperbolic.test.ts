import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareTrueAnomalyOfHyperbolic } from "./prepareTrueAnomalyOfHyperbolic";

describe("prepareTrueAnomalyOfHyperbolic", () => {
  test("meets cos ν = (e − cosh F) / (e cosh F − 1)", () => {
    const ecc: number = 1.8;
    const read = prepareTrueAnomalyOfHyperbolic(ecc);
    for (const f of [0.2, -1.5, 3]) {
      const nu: number = read(f);
      assert.ok(nclose(Math.cos(nu), (ecc - Math.cosh(f)) / (ecc * Math.cosh(f) - 1), 1e-13));
    }
  });

  test("approaches the asymptote acos(−1/e) as F grows", () => {
    assert.ok(nclose(prepareTrueAnomalyOfHyperbolic(2)(40), Math.acos(-0.5), 1e-14));
  });
});
