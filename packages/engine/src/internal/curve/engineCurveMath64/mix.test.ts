import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { mix } from "./mix";

describe("mix", () => {
  test("interpolates a + (b - a) t at the ends, the middle and beyond", () => {
    assert.deepEqual(mix([1, 2, 3], [5, 6, 7], 0), [1, 2, 3]);
    assert.deepEqual(mix([1, 2, 3], [5, 6, 7], 1), [5, 6, 7]);
    assert.deepEqual(mix([0, 0, 0], [2, 4, 6], 0.5), [1, 2, 3]);
    assert.deepEqual(mix([0, 0, 0], [2, 4, 6], 2), [4, 8, 12]);
    assert.deepEqual(mix([0, 0, 0], [2, 4, 6], -1), [-2, -4, -6]);
  });
});
