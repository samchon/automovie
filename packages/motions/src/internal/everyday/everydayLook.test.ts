import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanLook, IAutoMovieMotionHumanPrepared } from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanCut";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { everydayLook } from "./everydayLook";

describe("everydayLook", () => {
  test("plans an overlayable orienting turn with a full-span cut and deliberate gait blends", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(everydayLook(
      motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
        target: { kind: "point", frame: "world", at: { x: 1.5, y: 1.6, z: 1.5 } },
        duration: 1.2,
      }),
    ));

    assert.ok(Math.abs(prepared.end - 1.2) <= 1e-9);
    assert.equal(prepared.overlay, true);
    assert.deepEqual(prepared.interrupts.any, [
      { window: { start: 0, end: 1 }, kind: "inertialize", entry: 0 },
    ]);
    for (const gait of ["walk", "run"] as const)
      assert.deepEqual(prepared.interrupts[gait], [
        {
          window: { start: 0, end: 1 },
          kind: "inertialize",
          entry: 0,
          blend: AutoMovieMotionHumanCut.blend("deliberate"),
        },
      ]);
    assert.ok(prepared.contacts.some((c) => c.part === "leftFoot" && c.kind === "plant"));
    assert.ok(prepared.contacts.some((c) => c.part === "rightFoot" && c.kind === "plant"));
  });

  test("preserves an active entered standing posture instead of resetting arms to attention-pose", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const baseCtx = motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
      target: { kind: "point", frame: "world", at: { x: 0.4, y: 1.6, z: 2 } },
      duration: 0.8,
    });
    const activeCtx = {
      ...baseCtx,
      entry: {
        ...baseCtx.entry,
        pose: {
          ...baseCtx.entry.pose,
          joints: [
            ...baseCtx.entry.pose.joints.filter(
              (j) => j.bone !== "leftUpperArm" && j.bone !== "leftLowerArm",
            ),
            { bone: "leftUpperArm" as const, flexion: 75, abduction: 20, twist: 0 },
            { bone: "leftLowerArm" as const, flexion: 90, abduction: 0, twist: 0 },
          ],
        },
      },
    };
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(
      everydayLook(activeCtx),
    );
    const leftArmTrack = prepared.tracks.find(
      (t) => t.type === "joint" && t.bone === "leftUpperArm",
    );
    assert.ok(leftArmTrack !== undefined && leftArmTrack.type === "joint");
    // Entered standing pose holds the raised arm through the look instead of settling to hanging.
    assert.equal(leftArmTrack.entered, true);
    assert.equal(leftArmTrack.angles.degree, 0);
    assert.ok(
      Math.abs(leftArmTrack.angles.coefficients[0]! - 75) <= 1e-6,
      `expected raised leftUpperArm flexion ~75 deg, got ${leftArmTrack.angles.coefficients[0]}`,
    );
  });
});
