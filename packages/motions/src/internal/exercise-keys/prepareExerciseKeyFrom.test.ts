import { prepareExerciseKeyFrom } from "./prepareExerciseKeyFrom";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("writes the trunk, the shared limb and each side's own angles over the relaxed stand", async () => {
  const body = await humanFixtureBody("m-average");
  const relaxed = body.relaxed;
  const key = prepareExerciseKeyFrom(body)(
    { pitch: 10, roll: 2, yaw: -5, lift: 0.1, spine: [1, 2, 3], neck: 7 },
    { hip: 30, knee: 40, ankle: 5, elbow: 20 },
    { shoulder: 90, raise: 25 },
    { knee: 70, shrug: 4 },
  );
  assert.deepEqual([key.pitch, key.roll, key.yaw, key.lift], [10, 2, -5, 0.1]);
  // Left: the shared hip, knee and ankle, and its own shoulder and raise.
  assert.deepEqual(key.joints.leftUpperLeg, [30, 0, 0]);
  assert.deepEqual(key.joints.leftLowerLeg, [40, 0, 0]);
  assert.deepEqual(key.joints.leftFoot, [5, 0, 0]);
  assert.deepEqual(key.joints.leftUpperArm, [90, 25, 0]);
  assert.deepEqual(key.joints.leftLowerArm, [20, 0, 0]);
  // Right: its own knee replaces the shared one; the unstated raise is the
  // relaxed abduction.
  assert.deepEqual(key.joints.rightLowerLeg, [70, 0, 0]);
  assert.deepEqual(key.joints.rightUpperArm, [0, relaxed.rightUpperArm![1], 0]);
  assert.deepEqual(key.joints.rightShoulder, [0, 4, 0]);
  assert.deepEqual(key.joints.leftShoulder, [0, 0, 0]);
  // The trunk: a given spine, an unstated chest at zero, the neck's flexion.
  assert.deepEqual(key.joints.spine, [1, 2, 3]);
  assert.deepEqual(key.joints.chest, [0, 0, 0]);
  assert.deepEqual(key.joints.neck, [7, 0, 0]);
});

test("keeps the relaxed elbows and abductions when the limbs leave them unstated", async () => {
  const body = await humanFixtureBody("m-average");
  const relaxed = body.relaxed;
  const key = prepareExerciseKeyFrom(body)({}, {});
  assert.deepEqual([key.pitch, key.roll, key.yaw, key.lift], [0, 0, 0, 0]);
  for (const side of ["left", "right"] as const) {
    assert.deepEqual(key.joints[`${side}UpperArm`], [0, relaxed[`${side}UpperArm`]![1], 0]);
    assert.deepEqual(key.joints[`${side}LowerArm`], [relaxed[`${side}LowerArm`]![0], 0, 0]);
    assert.deepEqual(key.joints[`${side}UpperLeg`], [0, 0, 0]);
  }
  // A bone the key does not write keeps its relaxed angles, as a fresh map.
  assert.notEqual(key.joints, relaxed);
  for (const bone of Object.keys(relaxed) as (keyof typeof relaxed)[])
    if (!(bone in key.joints)) assert.fail(`${bone} dropped`);
});
