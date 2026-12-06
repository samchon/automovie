import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dropAxis } from "./dropAxis";

describe("dropAxis", () => {
  test("keeps the other two coordinates in order", () => {
    assert.deepEqual(dropAxis([1, 2, 3], 0), [2, 3]);
    assert.deepEqual(dropAxis([1, 2, 3], 1), [1, 3]);
    assert.deepEqual(dropAxis([1, 2, 3], 2), [1, 2]);
  });
});
