import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanSelfAction,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";

import { AutoMovieMotionHumanBase } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanRepeat } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanRepeat";
import { planHumanSelfAction } from "./planHumanSelfAction";
import { RECOVERY_CUTS } from "./RECOVERY_CUTS";
import { ROLL_BONES } from "./ROLL_BONES";
import { requireMotionValue } from "../test/motions/requireMotionValue";

/**
 * The roll's phases: 0.4 s to prepare, one second an orbit, a 0.15 s still
 * hold and a 0.4 s recovery, all scaled together by the clock's tempo. A
 * raise rises and lowers over the same transport of the hand's travel.
 */
describe("planHumanSelfAction", () => {
  test("gives each orbit one second against the 0.4 s preparation, and one peak cue each", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "neckRoll", count: 3 }),
    ));
    const start: number = time(plan, "strokeStart");
    const end: number = time(plan, "strokeEnd");
    const recover: number = time(plan, "recover");
    assert.ok(nclose((end - start) / start, 3 / 0.4));
    assert.ok(nclose((recover - end) / start, 0.15 / 0.4));
    assert.ok(nclose((plan.end - recover) / start, 1));
    assert.equal(plan.events.filter(({ name }): boolean => /^rollPeak\d+$/.test(name)).length, 3);
    assert.equal(plan.decisive, "strokeStart");
    assert.equal(plan.overlay, true);
    assert.deepEqual(plan.interrupts.any?.map(({ window }) => window), [
      { start: "recover", end: 1 },
    ]);
  });

  test("orbits twice by default", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "shoulderRoll" }),
    ));
    assert.equal(plan.events.filter(({ name }): boolean => /^rollPeak\d+$/.test(name)).length, 2);
  });

  test("raises the stretch for the rest of a yawn and lowers it in the rise's time", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "stretch" }),
    ));
    const start: number = time(plan, "strokeStart");
    const recover: number = time(plan, "recover");
    assert.ok(nclose(plan.end - recover, start), `${plan.end - recover} vs ${start}`);
    assert.ok(time(plan, "strokeEnd") > start);
    assert.ok(
      plan.defaults.some(({ key }): boolean => key === "selfAction.yawn"),
      plan.defaults.map(({ key }): string => key).join(", "),
    );
    assert.ok(plan.variations.length > 0);
    assert.deepEqual(plan.interrupts.any?.map(({ window }) => window), [
      { start: "recover", end: 1 },
    ]);
  });

  test("holds victory without the yawn and pumps the fist three times by default", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const victory: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "victory" }),
    ));
    assert.ok(!victory.defaults.some(({ key }): boolean => key === "selfAction.yawn"));
    assert.equal(pumps(victory), 0);
    const pump: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "fistPump" }),
    ));
    assert.equal(pumps(pump), 3);
    assert.equal(
      pumps(requireMotionValue(planHumanSelfAction(motionActionContext(body, { kind: "fistPump", count: 2 })))),
      2,
    );
  });

  test("composes a roll exactly as the direct entered base under the orbit", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSelfAction.IParams> =
      motionActionContext<IAutoMovieMotionHumanSelfAction.IParams>(body, { kind: "neckRoll", count: 2 });
    const compiled: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(context));
    const phases: IAutoMovieMotionHumanPhases<
      "start" | "prepare" | "strokeStart" | "strokeEnd" | "recover" | "end"
    > = requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult(context, {
      phases: [
        { name: "prepare", length: 0.4, event: false },
        { name: "strokeStart", length: 2 },
        { name: "strokeEnd", length: 0.15, still: true },
        { name: "recover", length: 0.4 },
      ],
    }));
    const direct: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanAuthoring.prepareResult(context, {
      phases,
      base: AutoMovieMotionHumanBase.entered(context, { phases }),
      family: "selfAction",
      decisive: "strokeStart",
      interrupts: RECOVERY_CUTS,
      overlay: true,
      parts: [AutoMovieMotionHumanRepeat.of(context, {
        phases,
        count: 2,
        start: "strokeStart",
        end: "strokeEnd",
        events: "rollPeak",
        stroke: requireMotionValue(AutoMovieMotionHumanRepeat.jointOrbit({
          bones: ROLL_BONES.neckRoll,
          flexion: 0.25,
          abduction: 0.25,
        })),
      })],
    }));
    assert.deepEqual(compiled.events, direct.events);
    assert.equal(compiled.end, direct.end);
    assert.equal(compiled.family, direct.family);
    assert.deepEqual(compiled.defaults, direct.defaults);
    assert.deepEqual(compiled.variations, direct.variations);
    assert.equal(compiled.interrupts, RECOVERY_CUTS);
  });

  test("binds each occurrence's count and reach without sharing the earlier one", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rolls: number[] = [3, 1, 2].map((count: number): number =>
      requireMotionValue(planHumanSelfAction(motionActionContext(body, { kind: "neckRoll", count })))
        .events.filter(({ name }): boolean => /^rollPeak\d+$/.test(name)).length,
    );
    assert.deepEqual(rolls, [3, 1, 2]);
    const stretch: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "stretch" }),
    ));
    const victory: IAutoMovieMotionHumanPrepared = requireMotionValue(planHumanSelfAction(
      motionActionContext(body, { kind: "victory" }),
    ));
    assert.ok(stretch.defaults.some(({ key }): boolean => key === "selfAction.yawn"));
    assert.ok(!victory.defaults.some(({ key }): boolean => key === "selfAction.yawn"));
    assert.equal(victory.interrupts, RECOVERY_CUTS);
  });

  test("refuses a pump count that is not an integer", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(planHumanSelfAction(motionActionContext(body, { kind: "fistPump", count: 0 })));
    assert.equal(refusal.axis, "count");
  });

  test("refuses a count that is not an integer", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const refusal: ReturnType<typeof readMotionFinding> = readMotionFinding(planHumanSelfAction(motionActionContext(body, { kind: "neckRoll", count: 1.5 })));
    assert.equal(refusal.axis, "count");
  });
});

function time(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const event: { time: number } | undefined = plan.events.find(
    (item): boolean => item.name === name,
  );
  assert.ok(event, name);
  return event.time;
}

function pumps(plan: IAutoMovieMotionHumanPrepared): number {
  return plan.events.filter(({ name }): boolean => /^pump\d+$/.test(name)).length;
}
