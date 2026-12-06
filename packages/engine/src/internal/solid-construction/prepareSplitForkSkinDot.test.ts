import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSplitForkSkinDot } from "./prepareSplitForkSkinDot";

describe("prepareSplitForkSkinDot", () => {
  test("adds the products of the components", () => {
    assert.equal(prepareSplitForkSkinDot([3, -4], [2, 5]), -14);
    assert.equal(prepareSplitForkSkinDot([1, 0], [0, 1]), 0);
  });
});
