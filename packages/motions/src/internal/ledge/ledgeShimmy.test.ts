import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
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
    const prepared = requireMotionValue(ledgeShimmy({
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
    }));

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

  test("reports the original entry and support-window findings", () => {
    const grips = { left: worldGrip(leftPalm), right: worldGrip(rightPalm) };
    const params = {
      grips,
      next: grips,
      lead: "left" as const,
      shift: 0.2,
      leadReach: 0.3,
      transfer: 0.2,
      followReach: 0.3,
      hold: 0.2,
    };
    const standing = ledgeShimmy(motionActionContext(body, params));
    assert.ok(!standing.success);
    assert.equal(standing.value, null);
    assert.deepEqual(standing.errors.map(({ kind, path, value }) => [kind, path, value]), [["base", "base", "standing"]]);

    const collapsed = ledgeShimmy({ ...hangEntry, params: { ...params, shift: 0 } });
    assert.ok(!collapsed.success);
    assert.equal(collapsed.value, null);
    assert.deepEqual(collapsed.errors.map(({ kind, path, value }) => [kind, path, value]), [
      ["parameter", "contacts[0].end", 0],
    ]);
  });
});
