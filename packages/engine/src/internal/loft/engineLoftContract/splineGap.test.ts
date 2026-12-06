import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { splineGap } from "./splineGap";

describe("splineGap", () => {
  test("takes one millionth of the span between the first and last stations", () => {
    assert.equal(splineGap([2, 5, 12]), 1e-6 * 10);
  });

  test("reads the span's magnitude whatever its direction", () => {
    assert.equal(splineGap([12, 5, 2]), 1e-6 * 10);
  });
});
