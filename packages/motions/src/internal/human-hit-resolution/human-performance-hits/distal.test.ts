import type { AutoMovieMotionHumanChannel } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { motionHumanChannel } from "../../action-channels/motionHumanChannel";
import { distal } from "./distal";

test("names the forearm of an arm and the shank of a leg", () => {
  for (const [channel, segment] of [
    ["leftArm", "leftLowerArm"],
    ["rightArm", "rightLowerArm"],
    ["leftLeg", "leftLowerLeg"],
    ["rightLeg", "rightLowerLeg"],
  ] as const)
    assert.equal(distal(channel), segment, channel);
});

test("names the forearm for a weapon carried on a finger (regression)", () => {
  // A fist or finger-bone weapon reads its channel as the hand; its striking
  // limb is the arm, so the distal long segment is the forearm, never a shank.
  assert.equal(distal(motionHumanChannel("leftIndexProximal")), "leftLowerArm");
  assert.equal(distal(motionHumanChannel("rightThumbDistal")), "rightLowerArm");
  assert.equal(distal(motionHumanChannel("rightHand")), "rightLowerArm");
  assert.equal(distal(motionHumanChannel("leftFoot")), "leftLowerLeg");
});

test("names no segment for the head, trunk or root, which strike with no limb", () => {
  for (const channel of ["head", "trunk", "root"] as const satisfies readonly AutoMovieMotionHumanChannel[])
    assert.equal(distal(channel), undefined, channel);
});
