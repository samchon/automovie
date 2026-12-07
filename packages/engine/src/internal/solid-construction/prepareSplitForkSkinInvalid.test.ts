
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { prepareSplitForkSkinInvalid } from "./prepareSplitForkSkinInvalid";

describe("prepareSplitForkSkinInvalid", () => {
  test("refuses with the reason as a sentence about the fork chart", () => {
    assert.throws(() => prepareSplitForkSkinInvalid("has no seam"), /The split fork chart has no seam\./);
  });
});
