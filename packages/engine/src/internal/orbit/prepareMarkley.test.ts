import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareMarkley } from "./prepareMarkley";

describe("prepareMarkley", () => {
  test("solves Kepler's equation E − e sin E = M to double precision", () => {
    for (const ecc of [0, 0.1, 0.5, 0.9, 0.999])
      for (const mean of [-3, -0.5, 0, 1e-3, 1, 2.9]) {
        const e: number = prepareMarkley(ecc)(mean);
        assert.ok(nclose(e - ecc * Math.sin(e), mean, 1e-14), `e=${ecc} M=${mean}`);
      }
  });

  test("first brings the mean anomaly into [−π, π)", () => {
    const e: number = prepareMarkley(0.3)(1 + 2 * Math.PI);
    assert.ok(nclose(e - 0.3 * Math.sin(e), 1, 1e-14));
  });
});
