import assert from "node:assert/strict";
import { beforeAll, describe, test } from "vitest";

import {
  AutoMovieCoreDefaultHumanoidRom,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { UP } from "../../reference-frames/UP";
import { humanFrameTurn } from "../../reference-frames/humanFrameTurn";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../test/motions/motionActionContext";
import { requireMotionValue } from "../../test/motions/requireMotionValue";
import { narrowSupportPosture } from "./narrowSupportPosture";
import { prepareSupportPostures } from "./prepareSupportPostures";

describe("prepareSupportPostures", () => {
  let body: IAutoMovieMotionHumanBody;
  let context: IAutoMovieMotionHumanActionContext;
  let preferred: IAutoMovieMotionHumanPosture;
  beforeAll(async () => {
    body = await humanFixtureBody("m-average");
    context = motionActionContext(body, {}, { at: { x: 1, y: 0, z: 2 }, yaw: 30 });
    preferred = {
      ...context.entry.posture,
      limbs: {},
      joints: {
        ...context.entry.posture.joints,
        leftUpperArm: [40, 5, 0],
        leftUpperLeg: [70, 0, 0],
      },
    };
  });

  test("bends the trunk and legs from standing and keeps the entered arms", () => {
    const { posture, stated } = read()({
      posture: { pitch: 10, joints: { rightUpperLeg: { flexion: 50 } } },
    });
    assert.deepEqual(
      posture.joints.leftUpperLeg,
      body.relaxed.leftUpperLeg ?? [0, 0, 0],
    );
    assert.equal(posture.joints.rightUpperLeg![0], 50);
    assert.equal(
      posture.joints.rightUpperLeg![1],
      body.relaxed.rightUpperLeg?.[1] ?? 0,
    );
    assert.deepEqual(posture.joints.leftUpperArm, [40, 5, 0]);
    assert.deepEqual([posture.pitch, posture.yaw], [10, 30]);
    assert.deepEqual([...stated], ["rightUpperLeg"]);
  });

  test("shares a joint's range and reflects a mirrored key", () => {
    const range = AutoMovieCoreDefaultHumanoidRom.leftUpperArm!.flexion!;
    const { posture } = read()({
      posture: {
        roll: 12,
        joints: {
          leftUpperArm: [
            { type: "jointRange", share: 0.5, toward: "maximum" },
            0,
            0,
          ],
        },
      },
      mirrored: true,
    });
    assert.equal(posture.joints.rightUpperArm![0], range.max / 2);
    assert.equal(posture.roll, -12);
  });

  test("faces a frame's heading by the shorter way and counts on from it", () => {
    const reader = read();
    const faced = reader({
      posture: { joints: {} },
      facing: {
        type: "world",
        transform: {
          position: { x: 0, y: 0, z: 0 },
          rotation: humanFrameTurn(-170),
        },
      },
    });
    assert.ok(Math.abs(faced.posture.yaw - 190) < 1e-9);
    const next = reader({ posture: { yaw: 20, joints: {} } }, 2);
    assert.ok(Math.abs(next.posture.yaw - 210) < 1e-9);
  });

  test("keeps the head end of a body that turns over", () => {
    const reader = read();
    const supine = reader({ posture: { pitch: -90, joints: {} } });
    const prone = reader({ posture: { pitch: 90, joints: {} } }, 2);
    const a: IAutoMovieVector3 = headEnd(supine.posture);
    const b: IAutoMovieVector3 = headEnd(prone.posture);
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1e-9);
  });

  test("reports a joint that has no such range and a bad share together", () => {
    const result = prepareSupportPostures(context, preferred)(
      {
        posture: {
          joints: {
            leftLowerLeg: [
              0,
              { type: "jointRange", share: 1, toward: "maximum" },
              0,
            ],
            rightLowerLeg: [
              0,
              { type: "jointRange", share: 1, toward: "maximum" },
              0,
            ],
          },
        },
      },
      "keys[0]",
      1,
    );
    assert.ok(!result.success);
    assert.deepEqual(
      result.errors.map(({ axis }) => axis),
      [
        "keys[0].posture.joints.leftLowerLeg.abduction",
        "keys[0].posture.joints.rightLowerLeg.abduction",
      ],
    );
  });

  test("narrows only the angles a shape leaves out", () => {
    const narrowed = narrowSupportPosture(
      {
        ...preferred,
        joints: { leftUpperLeg: [119, 0, 0], rightUpperLeg: [119, 0, 0] },
      },
      new Set(["leftUpperLeg"]),
      0.5,
    );
    assert.equal(narrowed.joints.leftUpperLeg![0], 119);
    assert.ok(narrowed.joints.rightUpperLeg![0] < 119);
  });

  /** A fresh reader that requires each key. */
  function read() {
    const reader = prepareSupportPostures(context, preferred);
    return (key: Parameters<typeof reader>[0], time: number = 1) =>
      requireMotionValue(reader(key, "keys[0]", time));
  }
});

/** Where the head lies from the hips. */
function headEnd(posture: IAutoMovieMotionHumanPosture): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(humanPostureHeading(posture), UP);
}
