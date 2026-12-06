import assert from "node:assert/strict";
import { test } from "node:test";

import { humanChannelMask } from "./humanChannelMask";
import { humanMaskChannels } from "./humanMaskChannels";

test("lists a mask's channels in their order", () => {
  // trunk 2, head 4, leftArm 128.
  assert.deepEqual(humanMaskChannels(134), ["trunk", "head", "leftArm"]);
  assert.deepEqual(humanMaskChannels(0), []);
});

test("returns every channel of the full mask, which masks back to itself", () => {
  const all = humanMaskChannels(511);
  assert.equal(all.length, 9);
  assert.equal(humanChannelMask(all), 511);
});

test("round-trips any channel set to its ordered, unrepeated channels", () => {
  assert.deepEqual(
    humanMaskChannels(humanChannelMask(["rightArm", "root", "rightArm", "head"])),
    ["root", "head", "rightArm"],
  );
});
