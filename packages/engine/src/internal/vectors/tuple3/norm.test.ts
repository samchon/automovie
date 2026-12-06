import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { norm } from "./norm";

describe("norm", () => {
  test("is the Euclidean length", () => {
    assert.strictEqual(norm([2, 3, 6]), 7);
  });

  test("does not overflow for components whose squares would", () => {
    // 3e200 and 4e200 are rounded decimals, so the 3-4-5 length holds to a
    // couple of ulps rather than exactly; a squared sum would be Infinity.
    assert.ok(Math.abs(norm([3e200, 4e200, 0]) / 5e200 - 1) <= 2 * Number.EPSILON);
  });
});
