import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieRigidTransform } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { frameBones as humanHandFrameBones } from "../hand-placement/human-hand/frameBones";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";
import { motionHumanHeld } from "./motionHumanHeld";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("motionHumanHeld", () => {
  test("expresses the held prop's world frame in the hand's grip frame and round-trips back to world", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const base = motionActionContext(body, {}, { holds: { right: "bottle" } });
    const propWorld: IAutoMovieRigidTransform = {
      position: { x: -0.25, y: 0.95, z: 0.22 },
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45),
    };
    const context = {
      ...base,
      entry: {
        ...base.entry,
        holdSites: { right: { site: "neck", grip: "power" as const, axialRoll: true } },
      },
      prop: () => ({
        prop: {
          subject: "bottle",
          frame: propWorld,
          points: {},
          affordances: [],
          shapes: [],
        },
        frame: (): IAutoMovieRigidTransform => propWorld,
      }),
    };

    const held = motionHumanHeld(context, "right", "bottle");
    assert.equal(held.prop, "bottle");
    assert.equal(held.side, "right");
    assert.equal(held.site, "neck");
    assert.equal(held.grip, "power");
    assert.equal(held.axialRoll, true);

    // Round-trip: hand grip world origin + R_hand * held.frame.position === propWorld.position.
    const bones = preparePoseBones(
      body,
      humanHandFrameBones(body, "right", "grip"),
    )(base.entry.pose);
    const handFrame = humanHandPrepareFrame(body, "right", "grip")(bones);
    const handRot = bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation;
    const reconstructed = AutoMovieEngineVector3.add(
      handFrame.point,
      AutoMovieEngineQuaternion.rotateVector(handRot, held.frame.position),
    );
    assert.ok(vclose(reconstructed, propWorld.position, 1e-9));
  });

  test("refuses when the hand holds nothing or holds a different prop", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const empty = motionActionContext(body, {});
    assert.throws(
      () => motionHumanHeld(empty, "left", "cup"),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "affordance" &&
        error.axis === "prop" &&
        error.value === "cup",
    );
    const other = motionActionContext(body, {}, { holds: { left: "book" } });
    assert.throws(
      () => motionHumanHeld(other, "left", "cup"),
      {
        name: "HumanRefusal",
        kind: "affordance",
        axis: "prop",
        value: "cup",
        feasible: { kind: "alternatives", values: ["book"] },
      },
    );
  });
});
