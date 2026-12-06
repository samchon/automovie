import type { IAutoMovieMotionHumanBase } from "@automovie/interface";

import { prepareHumanExerciseKeys } from "./prepareHumanExerciseKeys";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("places each key over the entry root, turned by the entry heading and raised by its lift", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {}, { at: { x: 2, y: 0.1, z: -1 }, yaw: 60 });
  const { root, yaw } = context.entry.posture;
  const keys: IAutoMovieMotionHumanBase.ISupportKey<"down" | "up">[] = [
    { time: "down", posture: { pitch: 30, roll: 0, yaw: 10, lift: -0.1, joints: { leftLowerLeg: [90, 0, 0] } } },
    { time: "up", stop: true, posture: { pitch: 0, roll: 5, yaw: 0, lift: 0, joints: {} } },
  ];
  const placed = prepareHumanExerciseKeys(context, keys);
  assert.deepEqual(placed.map(({ time }) => time), ["down", "up"]);
  assert.equal("stop" in placed[0]!, false);
  assert.equal(placed[1]!.stop, true);
  assert.deepEqual(placed[0]!.posture.root, { ...root, y: root.y - 0.1 * body.measure.stature });
  assert.deepEqual(placed[1]!.posture.root, root);
  assert.equal(placed[0]!.posture.yaw, yaw + 10);
  assert.equal(placed[0]!.posture.pitch, 30);
  assert.equal(placed[1]!.posture.roll, 5);
});

test("fills every bone any key names from the displayed entry in every key", async () => {
  const body = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const shown = Object.fromEntries(
    context.entry.pose.joints.map((j) => [j.bone, [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0]]),
  );
  const placed = prepareHumanExerciseKeys(context, [
    { time: "a", posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: { leftLowerLeg: [90, 0, 0] } } },
    { time: "b", posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: { rightLowerArm: [45, 0, 0] } } },
  ]);
  // Each key keeps its own angles and takes the other key's bone from the
  // entry, so a curve between them never reads an absent joint.
  assert.deepEqual(placed[0]!.posture.joints.leftLowerLeg, [90, 0, 0]);
  assert.deepEqual(placed[0]!.posture.joints.rightLowerArm, shown.rightLowerArm ?? context.entry.posture.joints.rightLowerArm ?? [0, 0, 0]);
  assert.deepEqual(placed[1]!.posture.joints.rightLowerArm, [45, 0, 0]);
  assert.deepEqual(placed[1]!.posture.joints.leftLowerLeg, shown.leftLowerLeg ?? context.entry.posture.joints.leftLowerLeg ?? [0, 0, 0]);
  // No bone outside the keys' union is written.
  assert.deepEqual(Object.keys(placed[0]!.posture.joints).sort(), ["leftLowerLeg", "rightLowerArm"]);
});
