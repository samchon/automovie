import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";

/** Seconds of agreement between an authored and a planned instant. */
const SECONDS: number = 1e-6;

/** The seconds of the named cue, or -1 when the plan lacks it. */
function at(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  return plan.events.find((event) => event.name === name)?.time ?? -1;
}

/** A plan's posture and world bones at an action second. */
function sampler(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanPrepared,
): (t: number) => { posture: IAutoMovieMotionHumanPosture; bones: IAutoMovieResolvedBones } {
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display = motionActionContext.prepareDisplay(body);
  return (t: number) => {
    const posture: IAutoMovieMotionHumanPosture = structuredClone(
      read(t, [], undefined, context.entry.posture),
    );
    return { posture, bones: display(posture).bones };
  };
}

/** A bone's world joint. */
function joint(bones: IAutoMovieResolvedBones, bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
  return bones[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
}

/** The midpoint of the two sides' joints of a bone. */
function mid(bones: IAutoMovieResolvedBones, left: AutoMovieHumanoidBone, right: AutoMovieHumanoidBone): IAutoMovieVector3 {
  const a: IAutoMovieVector3 = joint(bones, left);
  const b: IAutoMovieVector3 = joint(bones, right);
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

/** The distance between two points. */
function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

/** The distance from a point to the line through two others. */
function offLine(p: IAutoMovieVector3, a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const ab: IAutoMovieVector3 = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
  const ap: IAutoMovieVector3 = { x: p.x - a.x, y: p.y - a.y, z: p.z - a.z };
  const cross: IAutoMovieVector3 = {
    x: ab.y * ap.z - ab.z * ap.y,
    y: ab.z * ap.x - ab.x * ap.z,
    z: ab.x * ap.y - ab.y * ap.x,
  };
  return Math.hypot(cross.x, cross.y, cross.z) / Math.hypot(ab.x, ab.y, ab.z);
}

/**
 * Pin the mat exercise plans on the supported-stance planner.
 *
 * Scenarios:
 *
 * 1. Two push-ups from standing go down at `palms` and `plank`, lower and
 *    press at `bottom1`, `top1`, `bottom2`, `top2` a second apart, then step
 *    in and stand at `stood`, with the palms bearing until the stand and the
 *    feet through the end. At each top the elbows are straight; at each
 *    bottom they are bent past 60 degrees and the shoulders have dropped by
 *    more than half the forearm's length toward the mat.
 * 2. A set that stays down ends at its last `top` in the front support with
 *    the palms still bearing.
 * 3. A plank goes down the same way, holds to `held` for its authored
 *    seconds and stands. Midway through the hold the hips lie on the line
 *    from the shoulders to the ankles and the wrists are near the mat.
 * 4. A fractional or zero count and a zero hold refuse on their parameters.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names each cue the mat rows publish, the descent, the repetitions, the hold, the rise, the sampled pose outcomes and the refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public pushUp and plank templates with a stored body from a standing entry, inspects the cue times and contact windows, and samples the prepared posture at the cues.
 * @evidence contracts/development/testing.md#independent-expectations Each stance's authored move is one second, so the cue times are the running sum of whole stances: three to go down, two a repetition, three to stand. The pose bounds come from the body's own forearm length, the mat at height zero and the straight line a plank holds the body in.
 */
describe("exercise mat template plan", () => {
  test("Two push-ups go down, lower and press on a one-second cadence and stand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, { count: 2 });
    const set: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.pushUp(context);
    const cues: readonly [string, number][] = [
      ["palms", 1],
      ["plank", 3],
      ["bottom1", 4],
      ["top1", 5],
      ["bottom2", 6],
      ["top2", 7],
      ["stood", 10],
    ];
    for (const [name, second] of cues)
      assert.ok(nclose(at(set, name), second, SECONDS), `${name} at ${second} s`);
    assert.ok(nclose(set.end, 10, SECONDS), "the set ends standing at 10 s");
    assert.deepStrictEqual(set.yields, ["head"], "the working arms stay with the set");
    for (const hand of ["leftHand", "rightHand"] as const)
      assert.ok(set.contacts.some(({ part, end }) => part === hand && end < 1), `${hand} lets go before the end`);
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(set.contacts.some(({ part, end }) => part === foot && nclose(end, 1)), `${foot} bears through the end`);

    const sample = sampler(body, context, set);
    const entry: IAutoMovieResolvedBones = motionActionContext.prepareDisplay(body)(context.entry.posture).bones;
    const forearm: number = distance(joint(entry, "rightLowerArm"), joint(entry, "rightHand"));
    for (const i of [1, 2]) {
      const top = sample(at(set, `top${i}`));
      const bottom = sample(at(set, `bottom${i}`));
      for (const side of ["left", "right"] as const) {
        assert.ok((top.posture.joints[`${side}LowerArm`]?.[0] ?? 180) < 20, `the ${side} elbow is straight at top${i}`);
        assert.ok((bottom.posture.joints[`${side}LowerArm`]?.[0] ?? 0) > 60, `the ${side} elbow bends at bottom${i}`);
      }
      const drop: number =
        mid(top.bones, "leftUpperArm", "rightUpperArm").y -
        mid(bottom.bones, "leftUpperArm", "rightUpperArm").y;
      assert.ok(drop > forearm / 2, `the shoulders drop ${drop.toFixed(3)} m toward the mat at bottom${i}`);
    }
  });

  test("A set that stays down ends in the front support", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const set: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.pushUp(
      motionActionContext(body, { count: 1, stay: true }),
    );
    assert.ok(nclose(at(set, "top1"), 5, SECONDS) && nclose(set.end, 5, SECONDS), "the set ends at its last top");
    assert.strictEqual(at(set, "stood"), -1, "no stand follows");
    for (const part of ["leftHand", "rightHand", "leftFoot", "rightFoot"] as const)
      assert.ok(set.contacts.some((contact) => contact.part === part && nclose(contact.end, 1)), `${part} bears at the end`);
  });

  test("A plank holds a straight line for its authored seconds and stands", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext(body, { hold: 4 });
    const plank: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanMat.plank(context);
    assert.ok(nclose(at(plank, "plank"), 3, SECONDS) &&
        nclose(at(plank, "held"), 7, SECONDS) &&
        nclose(at(plank, "stood"), 10, SECONDS) &&
        nclose(plank.end, 10, SECONDS), "down by 3 s, held to 7 s, standing at 10 s");
    const { bones } = sampler(body, context, plank)(5);
    const shoulders: IAutoMovieVector3 = mid(bones, "leftUpperArm", "rightUpperArm");
    const hips: IAutoMovieVector3 = mid(bones, "leftUpperLeg", "rightUpperLeg");
    const ankles: IAutoMovieVector3 = mid(bones, "leftFoot", "rightFoot");
    const sag: number = offLine(hips, shoulders, ankles);
    assert.ok(sag < 0.06, `the hips lie ${sag.toFixed(3)} m off the shoulder-ankle line`);
    for (const hand of ["leftHand", "rightHand"] as const)
      assert.ok(joint(bones, hand).y < 0.12, `the ${hand} wrist is near the mat`);
    assert.ok(shoulders.y > hips.y && hips.y > ankles.y, "the line slopes down from the shoulders to the ankles");
  });

  test("Invalid counts and holds refuse", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const count of [0, 1.5]) {
      const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanMat.pushUp(motionActionContext(body, { count })),
      );
      assert.deepStrictEqual([refusal?.kind, refusal?.axis], ["parameter", "count"], `count ${count} refuses`);
    }
    const still = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanMat.plank(motionActionContext(body, { hold: 0 })),
    );
    assert.deepStrictEqual([still?.kind, still?.axis], ["parameter", "hold"], "a zero hold refuses");
  });
});
