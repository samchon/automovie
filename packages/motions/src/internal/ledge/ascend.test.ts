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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ascend } from "./ascend";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function worldFrame(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

describe("ledge ascend", async () => {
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
  const params = {
    grips: { left: worldFrame(leftPalm), right: worldFrame(rightPalm) },
    feet: {
      left: worldFrame({ x: leftPalm.x, y: leftPalm.y, z: leftPalm.z + 0.08 }),
      right: worldFrame({ x: rightPalm.x, y: rightPalm.y, z: rightPalm.z + 0.08 }),
    },
    lead: "left" as const,
    pull: 0.4,
    step: 0.35,
    follow: 0.35,
    transfer: 0.25,
    settle: 0.3,
    pressPose: key,
    stepPose: key,
    transferPose: key,
    finishPose: key,
  };

  test("authors pressed, leadFootDown, bothFeetDown, and handsFree instants with the requested ending base", () => {
    const crouched = ascend({ ...hangEntry, params }, "mantle", "crouched");
    assert.ok(nclose(crouched.end, 1.65, 1e-12));
    assert.equal(crouched.family, "mantle");
    assert.equal(crouched.decisive, "bothFeetDown");
    assert.deepEqual(crouched.base, { kind: "crouched" });

    const timeOf = (name: string): number | undefined =>
      crouched.events.find((e) => e.name === name)?.time;
    assert.ok(nclose(timeOf("pressed")!, 0.4, 1e-12));
    assert.ok(nclose(timeOf("leadFootDown")!, 0.75, 1e-12));
    assert.ok(nclose(timeOf("bothFeetDown")!, 1.1, 1e-12));
    assert.ok(nclose(timeOf("handsFree")!, 1.35, 1e-12));
    assert.equal(crouched.contacts.length, 4);

    assert.throws(
      () => ascend(motionActionContext(body, params), "climbUp", "standing"),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "base",
    );
  });
});
