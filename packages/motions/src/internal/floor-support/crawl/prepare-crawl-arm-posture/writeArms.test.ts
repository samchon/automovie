import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import type { IArmJoint } from "./IArmJoint";
import type { IDigits } from "./IDigits";
import { writeArms } from "./writeArms";

describe("writeArms", () => {
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0.4, z: 0 },
    yaw: 0,
    pitch: 70,
    roll: 0,
    joints: { spine: [5, 0, 0], leftIndexProximal: [20, 0, 0] },
    limbs: {
      leftArm: { point: { x: 0.3, y: 0, z: 0.4 }, bend: { x: 1, y: 0, z: 0 } },
      rightArm: { point: { x: -0.3, y: 0, z: 0.4 }, bend: { x: -1, y: 0, z: 0 } },
      leftLeg: { point: { x: 0.1, y: 0, z: -0.3 }, bend: { x: 0, y: 0, z: 1 } },
    },
  };
  // An arm joint whose reading names its ratio.
  function joint(bone: IArmJoint["bone"], scale: number): IArmJoint {
    return {
      bone,
      read: (ratio: number): readonly [number, number, number] => [
        scale * ratio,
        0,
        0,
      ],
    };
  }
  const none: IDigits = { list: [], blend: undefined };

  test("writes each arm's joints at the ratio and drops both arms' goals", () => {
    const out = writeArms(
      posture,
      0.5,
      {
        left: [joint("leftUpperArm", 40), joint("leftLowerArm", 80)],
        right: [joint("rightUpperArm", 60)],
      },
      { left: none, right: none },
    );
    assert.deepEqual(out.joints, {
      spine: [5, 0, 0],
      leftIndexProximal: [20, 0, 0],
      leftUpperArm: [20, 0, 0],
      leftLowerArm: [40, 0, 0],
      rightUpperArm: [30, 0, 0],
    });
    assert.deepEqual(out.limbs, { leftLeg: posture.limbs.leftLeg });
    assert.equal(out.root, posture.root);
    // The posture written over keeps its own goals.
    assert.ok(posture.limbs.leftArm !== undefined);
  });

  test("lays a hand's blend over its joints when one is given", () => {
    const out = writeArms(
      posture,
      0.25,
      { left: [], right: [] },
      {
        left: {
          list: [],
          blend: (ratio: number) => ({ leftThumbProximal: [ratio, 0, 0] }),
        },
        right: none,
      },
    );
    assert.deepEqual(out.joints.leftThumbProximal, [0.25, 0, 0]);
  });

  test("moves each listed digit from its fixed, own or neutral start", () => {
    const out = writeArms(
      posture,
      0.5,
      { left: [], right: [] },
      {
        left: {
          list: [
            { bone: "leftIndexProximal", fixed: undefined, to: [60, 0, 0] },
            { bone: "leftMiddleProximal", fixed: [10, 4, 0], to: [30, 0, 0] },
            { bone: "leftRingProximal", fixed: undefined, to: [40, 0, 8] },
          ],
          blend: undefined,
        },
        right: none,
      },
    );
    assert.deepEqual(out.joints.leftIndexProximal, [40, 0, 0]);
    assert.deepEqual(out.joints.leftMiddleProximal, [20, 2, 0]);
    assert.deepEqual(out.joints.leftRingProximal, [20, 0, 4]);
  });
});
