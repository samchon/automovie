import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { AutoMovieMotionHumanHandFrame } from "../../authoring/AutoMovieMotionHumanHandFrame";
import { ledgeHang } from "./ledgeHang";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

describe("ledgeHang", async () => {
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
        joints: { leftUpperArm: [170, 0, 0], rightUpperArm: [170, 0, 0] },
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
  const grips: { left: IAutoMovieMotionFrameTarget; right: IAutoMovieMotionFrameTarget } = {
    left: { type: "world", transform: { position: leftPalm, rotation: IDENTITY } },
    right: { type: "world", transform: { position: rightPalm, rotation: IDENTITY } },
  };

  test("maintains bilateral rim grips for the authored hold and declares ledge continuation cuts", () => {
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(ledgeHang({
      ...hangEntry,
      params: { grips, hold: 1.4 },
    }));
    assert.ok(nclose(prepared.end, 1.4, 1e-12));
    assert.deepEqual(prepared.ends, { kind: "hanging" });
    assert.equal(prepared.family, "ledgeHang");
    assert.equal(prepared.decisive, "hanging");
    assert.equal(prepared.contacts.length, 2);
    for (const target of ["ledgeShimmy", "mantle", "climbUp", "dropDown"]) {
      assert.ok(target in prepared.interrupts, `missing cut target ${target}`);
    }
  });

  test("refuses a non-hanging entry or non-positive hold duration", () => {
    const standing: ReturnType<typeof ledgeHang> = ledgeHang(motionActionContext(body, { grips, hold: 1 }));
    assert.ok(!standing.success);
    assert.equal(standing.value, null);
    assert.equal(standing.errors.length, 1);
    const base: IAutoMovieMotionError = standing.errors[0]!;
    assert.deepEqual([base.kind, base.path, base.value], ["base", "base", "standing"]);

    const empty: ReturnType<typeof ledgeHang> = ledgeHang({ ...hangEntry, params: { grips, hold: 0 } });
    assert.ok(!empty.success);
    assert.equal(empty.value, null);
    assert.equal(empty.errors.length, 1);
    const clock: IAutoMovieMotionError = empty.errors[0]!;
    assert.deepEqual([clock.kind, clock.path, clock.reason], ["parameter", "phases", "the phases have no length at all"]);
  });
});
