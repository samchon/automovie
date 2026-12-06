import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { GAUSS_LEGENDRE_8_NODES } from "./GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "./GAUSS_LEGENDRE_8_WEIGHTS";

describe("GAUSS_LEGENDRE_8_WEIGHTS", () => {
  test("integrate every monomial through degree 15 exactly on [-1, 1]", () => {
    // The integral of x^k over [-1, 1] is 2 / (k + 1) for even k and 0 for odd k.
    for (let k: number = 0; k <= 15; k++) {
      let sum: number = 0;
      for (let i: number = 0; i < 8; i++)
        sum += GAUSS_LEGENDRE_8_WEIGHTS[i]! * GAUSS_LEGENDRE_8_NODES[i]! ** k;
      assert.ok(Math.abs(sum - (k % 2 === 0 ? 2 / (k + 1) : 0)) <= 1e-15, `x^${k}: ${sum}`);
    }
  });

  test("miss x^16, the first degree the rule cannot integrate", () => {
    let sum: number = 0;
    for (let i: number = 0; i < 8; i++)
      sum += GAUSS_LEGENDRE_8_WEIGHTS[i]! * GAUSS_LEGENDRE_8_NODES[i]! ** 16;
    assert.ok(Math.abs(sum - 2 / 17) > 1e-6);
  });
});
