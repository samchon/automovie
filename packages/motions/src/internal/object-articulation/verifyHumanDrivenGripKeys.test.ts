import { AutoMovieCoreBoneIndex } from "@automovie/core";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanLimbTrackResult } from "../prepared-tracks/prepareHumanLimbTrackResult";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { verifyHumanDrivenGripKeys } from "./verifyHumanDrivenGripKeys";
import { readMotionFinding } from "../test/motions/readMotionFinding";

describe("admitHumanDrivenGripKeys", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("admits a reachable wrist key on the prop frame and refuses displaced or misrotated grip sites", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const wristBone = preparePoseBones(body, ["rightHand"])(context.entry.pose)[
      AutoMovieCoreBoneIndex.rightHand
    ]!;

    const goal = {
      reach: "exact" as const,
      point: wristBone.worldPosition,
      rotation: wristBone.worldRotation,
      bend: { x: -0.3, y: 0, z: -0.3 },
      contact: { x: 0, y: 0, z: 0 },
    };
    const propFrame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    // Independent planted feet cannot change a directly written wrist.
    const leg: IAutoMovieHumanLimbGoal = context.entry.posture.limbs.leftLeg!;
    let footReads: number = 0;
    const keys = [{
      time: 0,
      frame: propFrame,
      posture: {
        ...context.entry.posture,
        limbs: {
          ...context.entry.posture.limbs,
          leftLeg: {
            ...leg,
            get point(): IAutoMovieVector3 {
              ++footReads;
              return leg.point;
            },
          },
        },
      },
    }];
    const track: IAutoMovieMotionHumanPreparedLimb = requireMotionValue(prepareHumanLimbTrackResult({
      start: 0,
      end: 1.0,
      body,
      limb: "rightArm",
      input: "prop-frame",
      keys: [
        { time: 0, frame: propFrame, pose: context.entry.pose, type: "stop", goal },
        { time: 1.0, frame: propFrame, pose: context.entry.pose, type: "stop", goal },
      ],
      command: "unit",
    }));

    const unresolved: ReturnType<typeof verifyHumanDrivenGripKeys> = verifyHumanDrivenGripKeys({
      body,
      track,
      hand: "rightHand",
      keys,
      freedoms: [{ type: "path", along: { type: "world", transform: propFrame }, length: 1 }],
      point: wristBone.worldPosition,
      contact: { x: 0, y: 0, z: 0 },
      rotation: wristBone.worldRotation,
    }, 3);
    assert.ok(!unresolved.success);
    assert.equal(unresolved.value, null);
    assert.equal(unresolved.errors.length, 1);
    assert.equal(unresolved.errors[0]!.axis, "keys[0].freedom.along");
    assert.equal(unresolved.errors[0]!.location?.filmTime, 3);

    assert.equal(verifyHumanDrivenGripKeys({
      body,
      track,
      hand: "rightHand",
      keys,
      point: wristBone.worldPosition,
      contact: { x: 0, y: 0, z: 0 },
      rotation: wristBone.worldRotation,
    }).success, true);

    assert.equal(
      readMotionFinding(verifyHumanDrivenGripKeys({
          body,
          track,
          hand: "rightHand",
          keys,
          point: {
            x: wristBone.worldPosition.x + 0.2,
            y: wristBone.worldPosition.y,
            z: wristBone.worldPosition.z,
          },
          contact: { x: 0, y: 0, z: 0 },
          rotation: wristBone.worldRotation,
      })).axis,
      "keys[0].contact",
    );

    assert.equal(
      readMotionFinding(verifyHumanDrivenGripKeys({
          body,
          track,
          hand: "rightHand",
          keys,
          point: wristBone.worldPosition,
          contact: { x: 0, y: 0, z: 0 },
          rotation: identity,
      })).axis,
      "keys[0].rotation",
    );
    assert.equal(footReads, 0);

    // A goal on the gripping arm replaces its written joints and still
    // needs the ordered limb solve, including both planted legs.
    const held: typeof keys[number] = keys[0]!;
    const overridden: ReturnType<typeof verifyHumanDrivenGripKeys> = verifyHumanDrivenGripKeys({
      body,
      track,
      hand: "rightHand",
      keys: [{
        ...held,
        posture: {
          ...held.posture,
          limbs: {
            ...held.posture.limbs,
            rightArm: {
              ...goal,
              point: { ...goal.point, y: goal.point.y + 0.1 },
            },
          },
        },
      }],
      point: wristBone.worldPosition,
      contact: goal.contact,
      rotation: wristBone.worldRotation,
    });
    assert.ok(footReads > 0);
    assert.ok(!overridden.success);
    assert.ok(overridden.errors.some((error) => error.axis === "keys[0].contact"));
  });
});
