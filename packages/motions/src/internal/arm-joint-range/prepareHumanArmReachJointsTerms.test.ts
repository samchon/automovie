import assert from "node:assert/strict";
import { test } from "vitest";
import { prepareHumanArmReachJointsTerms } from "./prepareHumanArmReachJointsTerms";

test("compares distal twist with the forearm's range and omits immobile axes", () => {
  const shoulderFlexion = { min: -20, max: 90 };
  const shoulderTwist = { min: -45, max: 45 };
  const handFlexion = { min: -30, max: 45 };
  const handAbduction = { min: -15, max: 15 };
  const forearmTwist = { min: -30, max: 50 };
  const terms = prepareHumanArmReachJointsTerms({
    upper: { flexion: shoulderFlexion, abduction: null, twist: shoulderTwist },
    lower: { flexion: { min: 0, max: 120 }, abduction: null, twist: forearmTwist },
    hand: {
      flexion: handFlexion,
      abduction: handAbduction,
      twist: { min: 0, max: 1 },
    },
  });
  const free = {
    upper: { bone: "rightUpperArm", flexion: null, abduction: null, twist: 23 },
    lower: { bone: "rightLowerArm", flexion: 60, abduction: null, twist: -31 },
    effector: { bone: "rightHand", flexion: 3, abduction: -4, twist: 18 },
  } as const;
  assert.deepEqual(terms.map((term) => term(free)), [
    [0, shoulderFlexion],
    [23, shoulderTwist],
    [3, handFlexion],
    [-4, handAbduction],
    [18, forearmTwist],
  ]);
});
