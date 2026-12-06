import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeTuple } from "./normalizeTuple";

describe("normalizeTuple", () => {
  test("normalizes a tuple into a fresh tuple", () => {
    const value: [number, number, number] = [3, 0, 4];
    const normalized = normalizeTuple(value);
    // Scaling by the reciprocal length rounds within one ulp of 3/5 and 4/5.
    assert.ok(Math.abs(normalized[0] - 0.6) <= 2 ** -52);
    assert.equal(normalized[1], 0);
    assert.ok(Math.abs(normalized[2] - 0.8) <= 2 ** -52);
    assert.notEqual(normalized, value);
  });
});
