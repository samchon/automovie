import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareTrueAnomalyOfEccentric } from "./prepareTrueAnomalyOfEccentric";

describe("prepareTrueAnomalyOfEccentric", () => {
  test("meets cos ν = (cos E − e) / (1 − e cos E)", () => {
    const ecc: number = 0.4;
    const read = prepareTrueAnomalyOfEccentric(ecc);
    for (const e of [0.3, 1.2, -2.5]) {
      const nu: number = read(e);
      assert.ok(nclose(Math.cos(nu), (Math.cos(e) - ecc) / (1 - ecc * Math.cos(e)), 1e-14));
      assert.equal(Math.sign(nu), Math.sign(e));
    }
  });

  test("returns the eccentric anomaly itself on a circle and keeps the apsides", () => {
    assert.equal(prepareTrueAnomalyOfEccentric(0)(0.7), 0.7);
    assert.equal(prepareTrueAnomalyOfEccentric(0.6)(0), 0);
  });
});
