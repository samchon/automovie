import assert from "node:assert/strict";
import { test } from "node:test";

import { humanJointsChannels } from "./humanJointsChannels";

test("lists the channels of the angles' bones once each, body first and arms last", () => {
  assert.deepEqual(
    humanJointsChannels({
      rightUpperArm: [10, 0, 0],
      head: [5, 0, 0],
      leftIndexProximal: [20, 0, 0],
      neck: [2, 0, 0],
      leftLowerLeg: [30, 0, 0],
      spine: [1, 0, 0],
    }),
    ["trunk", "head", "leftLeg", "leftHand", "rightArm"],
  );
  assert.deepEqual(humanJointsChannels({}), []);
});
