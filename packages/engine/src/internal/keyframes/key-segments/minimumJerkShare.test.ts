import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { minimumJerkShare } from "./minimumJerkShare";

describe("minimumJerkShare", () => {
  test("reads 10u³ - 15u⁴ + 6u⁵ with exact ends and midpoint", () => {
    assert.deepEqual([0, 0.25, 0.5, 1].map(minimumJerkShare), [0, 53 / 512, 0.5, 1]);
  });

  test("is point-symmetric about the midpoint", () => {
    // The identity is exact in reals; binary64 evaluation differs by rounding.
    for (const u of [0.1, 0.3, 0.45])
      assert.ok(Math.abs(minimumJerkShare(1 - u) - (1 - minimumJerkShare(u))) <= 4 * Number.EPSILON);
  });
});
