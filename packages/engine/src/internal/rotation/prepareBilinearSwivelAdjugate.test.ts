import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareBilinearSwivelAdjugate } from "./prepareBilinearSwivelAdjugate";

describe("prepareBilinearSwivelAdjugate", () => {
  test("maps scaled coordinates through both Gram block adjugates", () => {
    // Scaled d = (1, 2, 3, 4); the (0,3) block [[1, c], [c, 1]] and the
    // (1,2) block [[1, -c], [-c, 1]] at c = 1/2 give (3, 1/2, 2, 9/2).
    assert.deepEqual(prepareBilinearSwivelAdjugate(0.5)([2, 4, 6, 8], 2), [
      3, 0.5, 2, 4.5,
    ]);
  });

  test("keeps exact zero coefficients", () => {
    assert.deepEqual(prepareBilinearSwivelAdjugate(0.5)([0, 0, 0, 1], 1), [
      0.5, 0, 0, 1,
    ]);
  });

  test("refuses a nonzero coefficient lost to the common scale", () => {
    // The smallest subnormal halved rounds to zero.
    assert.equal(
      prepareBilinearSwivelAdjugate(0.25)([2, Number.MIN_VALUE, 0, 0], 2),
      null,
    );
  });
});
