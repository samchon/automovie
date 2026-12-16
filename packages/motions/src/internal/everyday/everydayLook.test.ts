import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionTarget,
  IAutoMovieRandom,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { everydayLook } from "./everydayLook";

describe("everydayLook", (): void => {
  type IContext = IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams>;
  type IJoint = IContext["entry"]["pose"]["joints"][number];

  const target: IAutoMovieMotionTarget = {
    kind: "point", frame: "world", at: { x: 1.5, y: 1.6, z: 1.5 },
  };

  test("plans an overlayable orienting turn with a full-span cut and deliberate gait blends", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const prepared: IAutoMovieMotionHumanPrepared = requireMotionValue(everydayLook(
      motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
        target,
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
          blend: 0.3,
        },
      ]);
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(prepared.contacts.some(
        (c: IAutoMovieMotionHumanPreparedContact): boolean => c.part === part && c.kind === "plant",
      ));
  });

  test("binds the cue, dwell and cuts independently on each turn", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IContext = motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, { target, cue: "signal" });
    const draws: string[] = [];
    const cued: IAutoMovieMotionHumanPrepared = requireMotionValue(everydayLook({
      ...context,
      random(channel: string): IAutoMovieRandom {
        draws.push(channel);
        return context.random(channel);
      },
    }));
    assert.deepEqual(draws, [
      "variation/variation.reaction.heard:look.cue/0",
      "variation/look.hold/0",
      "swayX",
      "swayZ",
    ]);
    const immediate: IAutoMovieMotionHumanPrepared = requireMotionValue(
      everydayLook({ ...context, params: { target, duration: 1.2 } }),
    );
    assert.notEqual(cued.interrupts.walk, immediate.interrupts.walk);
    assert.deepEqual(immediate.variations, []);
    assert.equal(cued.variations.length, 2);
    const [reaction, dwell]: typeof cued.variations = cued.variations;
    assert.ok(reaction?.key === "variation.reaction.heard" && dwell?.key === "look.hold");
    assert.equal(cued.events.length, 2);
    const [eyes, settled]: typeof cued.events = cued.events;
    assert.ok(eyes?.name === "gazeOn" && settled?.name === "settled");
    // The saccade saturates at 30 degrees. An unexpected cue delays the head by 32.5 ms.
    assert.ok(nclose(eyes.time, reaction.value + 0.087));
    assert.ok(nclose(settled.time, immediate.events[1]!.time + reaction.value + 0.0325));
    assert.ok(nclose(cued.end, settled.time + dwell.value));
  });

  test("stops before timing on a missing target and before base draws on a refused turn", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IContext = motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
      target: { kind: "none" },
      get duration(): number {
        throw new Error("A refused target has no clock");
      },
    });
    const draws: string[] = [];
    const observed: IContext = {
      ...context,
      random(channel: string): IAutoMovieRandom {
        draws.push(channel);
        return context.random(channel);
      },
    };
    const missing: ReturnType<typeof everydayLook> = everydayLook(observed);
    assert.ok(!missing.success);
    assert.equal(missing.value, null);
    assert.equal(missing.errors.length, 1);
    assert.equal(missing.errors[0]!.axis, "target");
    assert.deepEqual(draws, []);
    const refused: ReturnType<typeof everydayLook> = everydayLook({
      ...observed, params: { target, cue: "signal", duration: 0 },
    });
    assert.ok(!refused.success);
    assert.equal(refused.value, null);
    assert.equal(refused.errors.length, 1);
    assert.equal(refused.errors[0]!.axis, "duration");
    assert.deepEqual(draws, ["variation/variation.reaction.heard:look.cue/0"]);
  });

  test("preserves an active entered standing posture instead of resetting arms to attention-pose", async (): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const baseCtx: IContext = motionActionContext<IAutoMovieMotionHumanLook.IParams>(body, {
      target: { kind: "point", frame: "world", at: { x: 0.4, y: 1.6, z: 2 } },
      duration: 0.8,
    });
    const activeCtx: IContext = {
      ...baseCtx,
      entry: {
        ...baseCtx.entry,
        pose: {
          ...baseCtx.entry.pose,
          joints: [
            ...baseCtx.entry.pose.joints.filter(
              (j: IJoint): boolean => j.bone !== "leftUpperArm" && j.bone !== "leftLowerArm",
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
    const leftArmTrack: IAutoMovieMotionHumanPreparedTrack | undefined = prepared.tracks.find(
      (t: IAutoMovieMotionHumanPreparedTrack): boolean => t.type === "joint" && t.bone === "leftUpperArm",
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
