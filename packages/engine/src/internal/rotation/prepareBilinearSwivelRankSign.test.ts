import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearSwivelRankSign } from "./prepareBilinearSwivelRankSign";

describe("prepareBilinearSwivelRankSign", () => {
  test("reads twice the determinant form of equal vectors without coupling", () => {
    const sign = prepareBilinearSwivelRankSign(0);
    // 2 (a0 a3 - a1 a2) for (1, 0, 0, 1), (0, 1, 1, 0) and (1, 0, 0, 0).
    assert.equal(sign([1, 0, 0, 1], [1, 0, 0, 1]), 1);
    assert.equal(sign([0, 1, 1, 0], [0, 1, 1, 0]), -1);
    assert.equal(sign([1, 0, 0, 0], [1, 0, 0, 0]), 0);
  });

  test("adds the coupled diagonal and mixed terms", () => {
    // (1 + c^2)(a0 b3 + a3 b0 - a1 b2 - a2 b1) + 2 c a.b at c = 1/2:
    // a = (1, 0, 0, 0), b = (-5, 0, 0, 4) gives (5/4) 4 - 5 = 0.
    const sign = prepareBilinearSwivelRankSign(0.5);
    assert.equal(sign([1, 0, 0, 0], [-5, 0, 0, 4]), 0);
    assert.equal(sign([1, 0, 0, 0], [-5, 0, 0, 5]), 1);
    assert.equal(sign([0, 1, 0, 0], [0, -1, 0, 0]), -1);
  });

  test("keeps a unit sum that rounded products cancel", () => {
    // (2^27 + 1)^2 - (2^54 + 2^28) = 1, though the rounded square equals
    // 2^54 + 2^28.
    const k = 2 ** 27 + 1;
    assert.equal(
      prepareBilinearSwivelRankSign(0)([k, 1, 0, 0], [0, 0, 2 ** 54 + 2 ** 28, k]),
      1,
    );
  });
});
