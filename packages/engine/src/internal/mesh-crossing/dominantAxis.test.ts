import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { dominantAxis } from "./dominantAxis";

describe("dominantAxis", () => {
  test("picks the axis of largest magnitude, either sign", () => {
    assert.equal(dominantAxis([0.1, -3, 2]), 1);
    assert.equal(dominantAxis([0, 0, -1]), 2);
  });

  test("keeps the first axis on a tie", () => {
    assert.equal(dominantAxis([1, -1, 1]), 0);
    assert.equal(dominantAxis([0, 2, 2]), 1);
  });
});
