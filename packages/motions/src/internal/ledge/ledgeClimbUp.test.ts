import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanTrunk } from "../../authoring/AutoMovieMotionHumanTrunk";
import { ledgeClimbUp } from "./ledgeClimbUp";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function worldFrame(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

describe("ledgeClimbUp", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hangEntry = motionActionContext(
    body,
    {},
    {
      base: { kind: "hanging" },
      supports: [],
      posture: {
        root: { x: 0, y: -0.45, z: -0.22 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: { leftUpperArm: [150, 0, 0], rightUpperArm: [150, 0, 0] },
        limbs: {},
      },
    },
  );
  const leftPalm = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "left", "grip")(
    hangEntry.entry.pose,
  ).point;
  const rightPalm = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(
    hangEntry.entry.pose,
  ).point;
  const key = AutoMovieMotionHumanTrunk.pitchKey(hangEntry);

  test("finishes standing in the climbUp family with bothFeetDown decisive", () => {
    const prepared = ledgeClimbUp({
      ...hangEntry,
      params: {
        grips: { left: worldFrame(leftPalm), right: worldFrame(rightPalm) },
        feet: {
          left: worldFrame({ x: leftPalm.x, y: leftPalm.y, z: leftPalm.z + 0.08 }),
          right: worldFrame({ x: rightPalm.x, y: rightPalm.y, z: rightPalm.z + 0.08 }),
        },
        lead: "left",
        pull: 0.4,
        step: 0.35,
        follow: 0.35,
        transfer: 0.25,
        settle: 0.35,
        pressPose: key,
        stepPose: key,
        transferPose: key,
        finishPose: key,
      },
    });
    assert.equal(prepared.family, "climbUp");
    assert.deepEqual(prepared.base, { kind: "standing" });
    assert.equal(prepared.decisive, "bothFeetDown");
    assert.ok(nclose(prepared.end, 1.7, 1e-12));
  });
});
