import type {
  AutoMovieHumanoidBone,
  AutoMovieMotionHumanChannel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { motionHumanChannel } from "./motionHumanChannel";

test("gives each bone the channel that owns its joint", () => {
  const cases: [AutoMovieHumanoidBone, AutoMovieMotionHumanChannel][] = [
    // The torso and the shoulder girdles are the trunk's.
    ["hips", "trunk"],
    ["spine", "trunk"],
    ["upperChest", "trunk"],
    ["leftShoulder", "trunk"],
    ["rightShoulder", "trunk"],
    // The neck, the head, the jaw and the eyes are the head's.
    ["neck", "head"],
    ["head", "head"],
    ["jaw", "head"],
    ["leftEye", "head"],
    ["rightEye", "head"],
    // The arm chain ends at the wrist; the fingers are the hand's.
    ["leftUpperArm", "leftArm"],
    ["rightLowerArm", "rightArm"],
    ["leftHand", "leftArm"],
    ["leftThumbMetacarpal", "leftHand"],
    ["rightIndexProximal", "rightHand"],
    ["rightLittleDistal", "rightHand"],
    // Everything else on a side is its leg, the toes included.
    ["leftUpperLeg", "leftLeg"],
    ["rightLowerLeg", "rightLeg"],
    ["leftFoot", "leftLeg"],
    ["rightToes", "rightLeg"],
  ];
  for (const [bone, channel] of cases)
    assert.equal(motionHumanChannel(bone), channel, bone);
});
