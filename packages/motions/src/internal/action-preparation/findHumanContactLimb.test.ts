import type {
  AutoMovieHumanLimb,
  IAutoMovieMotionHumanPreparedContact,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { findHumanContactLimb } from "./findHumanContactLimb";

test("preserves the side of limb contacts and leaves body contacts unowned", () => {
  const expected: Record<
    IAutoMovieMotionHumanPreparedContact["part"],
    AutoMovieHumanLimb | undefined
  > = {
    leftFoot: "leftLeg",
    leftLowerLeg: "leftLeg",
    leftUpperLeg: "leftLeg",
    rightFoot: "rightLeg",
    rightLowerLeg: "rightLeg",
    rightUpperLeg: "rightLeg",
    leftHand: "leftArm",
    leftLowerArm: "leftArm",
    leftUpperArm: "leftArm",
    rightHand: "rightArm",
    rightLowerArm: "rightArm",
    rightUpperArm: "rightArm",
    seat: undefined,
    back: undefined,
    head: undefined,
    chest: undefined,
  };
  for (const part of Object.keys(expected) as (keyof typeof expected)[])
    assert.equal(findHumanContactLimb(part), expected[part], part);
});
