import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanArmReachJointsAliased } from "./prepareHumanArmReachJointsAliased";
import { prepareHumanArmReachJointsBeyond } from "./prepareHumanArmReachJointsBeyond";
import { prepareHumanArmReachJointsTerms } from "./prepareHumanArmReachJointsTerms";

test("reads each joint angle at the equivalent turn nearest its own range", () => {
  const alias = prepareHumanArmReachJointsAliased({
    flexion: { min: -20, max: 20 },
    abduction: { min: 10, max: 20 },
    twist: null,
  });
  assert.deepEqual(
    alias({
      bone: "rightUpperArm", flexion: 350, abduction: -350, twist: null,
    }),
    { bone: "rightUpperArm", flexion: -10, abduction: 10, twist: 0 },
  );
});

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

test("reports the greatest range displacement on the requested arm", () => {
  const read = prepareHumanArmReachJointsBeyond("left");
  assert.equal(
    read([{ part: "UpperArm", axis: "flexion", degrees: 0.01 }]),
    null,
  );
  assert.deepEqual(
    read([
      { part: "UpperArm", axis: "flexion", degrees: 2 },
      { part: "LowerArm", axis: "twist", degrees: 3 },
      { part: "Hand", axis: "abduction", degrees: 3 },
    ]),
    { bone: "leftLowerArm", axis: "twist", degrees: 3 },
  );
});
