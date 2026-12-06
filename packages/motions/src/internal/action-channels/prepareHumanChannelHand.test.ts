import assert from "node:assert/strict";
import { test } from "node:test";

import { prepareHumanChannelHand } from "./prepareHumanChannelHand";

test("claims every digit of a claimed hand and each named digit of its own side", () => {
  assert.deepEqual(prepareHumanChannelHand(["leftHand", "rightRing"], true), {
    hand: true,
    thumb: true,
    index: true,
    middle: true,
    ring: true,
    little: true,
  });
  assert.deepEqual(prepareHumanChannelHand(["leftHand", "rightRing"], false), {
    hand: false,
    thumb: false,
    index: false,
    middle: false,
    ring: true,
    little: false,
  });
  // An arm's claim is not its hand's.
  assert.deepEqual(prepareHumanChannelHand(["leftArm"], true), {
    hand: false,
    thumb: false,
    index: false,
    middle: false,
    ring: false,
    little: false,
  });
});
