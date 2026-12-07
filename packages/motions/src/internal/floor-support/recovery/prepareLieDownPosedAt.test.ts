import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanLieDown, IAutoMovieMotionHumanPosture, IAutoMovieQuaternion } from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { prepareLieDownPosedAt } from "./prepareLieDownPosedAt";

describe("prepareLieDownPosedAt", () => {
  const standing: IAutoMovieMotionHumanPosture = { root: { x: 1, y: 0, z: 2 }, yaw: 40, pitch: 0, roll: 0, joints: {}, limbs: {} };
  const supine: IAutoMovieMotionHumanLieDown.IPose = { pitch: -90, roll: 0, joints: {} };
  const side: IAutoMovieMotionHumanLieDown.IPose = { pitch: -90, roll: 70, joints: {} };
  const blend = (weight: number): IAutoMovieMotionHumanPosture["joints"] => ({ spine: [weight, 0, 0] });
  function aligned(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
    return Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
  }

  test("tilts linearly from the earlier key to the later at the standing heading, about the rig origin", () => {
    const at = prepareLieDownPosedAt({
      standing,
      from: { pitch: 0, roll: 0, joints: {} },
      to: { pitch: -30, roll: 10, joints: {} },
      rollSide: undefined,
      blend,
    });
    for (const ratio of [0, 0.25, 1]) {
      const posed: IAutoMovieMotionHumanPosture = at(ratio);
      assert.equal(posed.yaw, 40);
      assert.equal(posed.pitch, ratio === 0 ? 0 : -30 * ratio);
      assert.equal(posed.roll, 10 * ratio);
      assert.deepEqual(posed.root, { x: 0, y: 0, z: 0 });
      assert.deepEqual(posed.joints, { spine: [ratio, 0, 0] });
    }
  });

  test("starts a roll onto either side from the supine orientation, without a jump", () => {
    for (const rollSide of ["left", "right"] as const) {
      const at = prepareLieDownPosedAt({ standing, from: supine, to: side, rollSide, blend });
      assert.equal(at(0).pitch, -90);
      assert.ok(aligned(humanPostureHeading(at(1e-9)), humanPostureHeading(at(0))) >= 1 - 1e-12, rollSide);
    }
  });

  test("turns the two sides' rolls by the same angle about the long axis in opposite senses", () => {
    const left = prepareLieDownPosedAt({ standing, from: supine, to: side, rollSide: "left", blend })(1);
    const right = prepareLieDownPosedAt({ standing, from: supine, to: side, rollSide: "right", blend })(1);
    const start: IAutoMovieQuaternion = humanPostureHeading(prepareLieDownPosedAt({ standing, from: supine, to: side, rollSide: "left", blend })(0));
    // Each roll is a 70 degree turn away from supine: cos(35 deg) of the start.
    assert.ok(Math.abs(aligned(humanPostureHeading(left), start) - Math.cos((35 * Math.PI) / 180)) <= 1e-12);
    assert.ok(Math.abs(aligned(humanPostureHeading(right), start) - Math.cos((35 * Math.PI) / 180)) <= 1e-12);
    assert.ok(aligned(humanPostureHeading(left), humanPostureHeading(right)) < 1 - 1e-6);
    assert.deepEqual(left.joints, { spine: [1, 0, 0] });
  });
});
