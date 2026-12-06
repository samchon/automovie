import assert from "node:assert/strict";
import { test } from "node:test";

import { humanChannelMask } from "./humanChannelMask";

test("unites the channels' bits, whatever their order and repeats", () => {
  // root 1, trunk 2, leftLeg 8, rightLeg 16.
  assert.equal(humanChannelMask(["root", "trunk", "leftLeg", "rightLeg"]), 27);
  assert.equal(humanChannelMask(["rightLeg", "root", "root", "leftLeg", "trunk"]), 27);
  assert.equal(humanChannelMask([]), 0);
});
