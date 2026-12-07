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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { ledgeShimmy } from "./ledgeShimmy";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function worldGrip(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY } };
}

describe("ledgeShimmy", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const hangEntry = motionActionContext(
    body,
    {},
    {
      base: { kind: "hanging" },
      supports: [],
      posture: {
        root: { x: 0, y: 0.2, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        joints: { leftUpperArm: [160, 0, 0], rightUpperArm: [160, 0, 0] },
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

  test("sequences staggered lead and follow grip releases and arrivals on the authored clock", () => {
    const prepared = ledgeShimmy({
      ...hangEntry,
      params: {
        grips: { left: worldGrip(leftPalm), right: worldGrip(rightPalm) },
        next: {
          left: worldGrip({ ...leftPalm, x: leftPalm.x + 0.08 }),
          right: worldGrip({ ...rightPalm, x: rightPalm.x + 0.08 }),
        },
        lead: "left",
        shift: 0.2,
        leadReach: 0.3,
        transfer: 0.2,
        followReach: 0.3,
        hold: 0.25,
      },
    });

    assert.ok(nclose(prepared.end, 1.25, 1e-12));
    assert.deepEqual(prepared.ends, { kind: "hanging" });
    assert.equal(prepared.family, "ledgeShimmy");
    assert.equal(prepared.decisive, "arrived");
    const eventTime = (name: string): number | undefined =>
      prepared.events.find((e) => e.name === name)?.time;
    assert.ok(nclose(eventTime("leadRelease")!, 0.2, 1e-12));
    assert.ok(nclose(eventTime("leadGrip")!, 0.5, 1e-12));
    assert.ok(nclose(eventTime("followRelease")!, 0.7, 1e-12));
    assert.ok(nclose(eventTime("arrived")!, 1.0, 1e-12));
    assert.equal(prepared.contacts.length, 4);
  });

  test("refuses non-hanging entries", () => {
    assert.throws(
      () =>
        ledgeShimmy(
          motionActionContext(body, {
            grips: { left: worldGrip(leftPalm), right: worldGrip(rightPalm) },
            next: { left: worldGrip(leftPalm), right: worldGrip(rightPalm) },
            lead: "left",
            shift: 0.2,
            leadReach: 0.3,
            transfer: 0.2,
            followReach: 0.3,
            hold: 0.2,
          }),
        ),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal && err.axis === "base",
    );
  });
});
