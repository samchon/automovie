import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanLimbTrack } from "../prepared-tracks/prepareHumanLimbTrack";
import { admitHumanDrivenGripKeys } from "./admitHumanDrivenGripKeys";

describe("admitHumanDrivenGripKeys", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };

  test("admits a reachable wrist key on the prop frame and refuses displaced or misrotated grip sites", async () => {
    const body = await humanFixtureBody("m-average");
    const context = motionActionContext(body, {});
    const wristBone = preparePoseBones(body, ["rightHand"])(context.entry.pose)[
      AutoMovieEngineBoneIndex.rightHand
    ]!;

    const goal = {
      reach: "exact" as const,
      point: wristBone.worldPosition,
      rotation: wristBone.worldRotation,
      bend: { x: -0.3, y: 0, z: -0.3 },
      contact: { x: 0, y: 0, z: 0 },
    };
    const propFrame = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    const keys = [{ time: 0, frame: propFrame, posture: context.entry.posture }];
    const track = prepareHumanLimbTrack({
      start: 0,
      end: 1.0,
      body,
      limb: "rightArm",
      input: "prop-frame",
      keys: [
        { time: 0, frame: propFrame, posture: context.entry.posture, type: "stop", goal },
        { time: 1.0, frame: propFrame, posture: context.entry.posture, type: "stop", goal },
      ],
      command: "unit",
    });

    admitHumanDrivenGripKeys({
      body,
      track,
      hand: "rightHand",
      keys,
      point: wristBone.worldPosition,
      contact: { x: 0, y: 0, z: 0 },
      rotation: wristBone.worldRotation,
    });

    assert.throws(
      () =>
        admitHumanDrivenGripKeys({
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
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "keys[0].contact",
    );

    assert.throws(
      () =>
        admitHumanDrivenGripKeys({
          body,
          track,
          hand: "rightHand",
          keys,
          point: wristBone.worldPosition,
          contact: { x: 0, y: 0, z: 0 },
          rotation: identity,
        }),
      (err: unknown) =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.axis === "keys[0].rotation",
    );
  });
});
