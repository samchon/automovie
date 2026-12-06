import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stableInterpolate } from "./stableInterpolate";

describe("stableInterpolate", () => {
  test("returns each end exactly at ratios 0 and 1", () => {
    assert.equal(stableInterpolate(0.1, 0.7, 0), 0.1);
    assert.equal(stableInterpolate(0.1, 0.7, 1), 0.7);
    assert.equal(stableInterpolate(-4, 4, 0.25), -2);
  });
});
