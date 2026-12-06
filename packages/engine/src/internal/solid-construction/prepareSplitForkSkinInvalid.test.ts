import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSplitForkSkinInvalid } from "./prepareSplitForkSkinInvalid";

describe("prepareSplitForkSkinInvalid", () => {
  test("refuses with the reason as a sentence about the fork chart", () => {
    assert.throws(() => prepareSplitForkSkinInvalid("has no seam"), /The split fork chart has no seam\./);
  });
});
