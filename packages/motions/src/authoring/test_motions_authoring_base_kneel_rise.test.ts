import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Verify a half-kneel rise from the displayed entry before and after a dwell.
 *
 * Scenarios:
 * 1. An entered left knee bears through the authored release, then both feet
 *    stand by the authored settling instant.
 * 2. A kneeling dwell keeps the pose and bearings and can lead into the rise.
 * 3. The standing entry, wrong knee, missing knee bearing, shifted pose,
 *    moving entry and moving carrier refuse.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The cases name the knee release, retained supports and refused entries.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the descent, dwell and rise with the public base and authoring commands and observe displayed poses with the evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Compare release and settlement to the authored clock, the opening to the displayed entry and the exit to the original standing pose within film tolerance.
 */
export async function test_motions_authoring_base_kneel_rise(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const subject: string = "actor";
  const take: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "half-kneel-rise",
    performers: [{
      subject, body, at: { x: 1, y: 0, z: 2 }, yaw: 32,
      proficiency: { type: "level", level: "trained" },
    }],
    composition: AutoMovieMotionHumanChain.subject(subject)
      .play({ name: "halfKneelDescent", params: {}, template: descend })
      .play({ name: "kneelingDwell", params: {}, template: dwell })
      .play({ name: "halfKneelRise", params: {}, template: rise }).node,
  });
  const [descent, held, ascent] = take.segments(subject);
  assert.ok(descent && held && ascent);
  const standing: IAutoMovieMotionHumanActionContext = descent.context;
  const kneeling: IAutoMovieMotionHumanActionContext = held.context;
  const dwelled: IAutoMovieMotionHumanActionContext = ascent.context;
  assert.equal(dwelled.entry.from?.name, "kneelingDwell");

  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const landmarks = ["hips", "leftLowerLeg", "leftFoot", "rightFoot"] as const;
  const bones = body.poseResolution.prepareBones(landmarks);
  const stance: IAutoMovieResolvedBones = bones.map(standing.entry.pose);
  const { from: _previous, ...staged } = dwelled.entry;
  const noPredecessor: IAutoMovieMotionHumanActionContext = {
    ...dwelled,
    entry: staged,
  };
  checkRise(dwelled, ascent.motion);
  checkRise(kneeling, rise(kneeling));
  checkRise(noPredecessor, rise(noPredecessor));

  const props = riseProps(dwelled);
  const wrongBase = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanBase.kneelDown(standing, props),
  );
  assert.equal(wrongBase?.kind, "base");
  assert.equal(wrongBase?.axis, "base");
  const root = dwelled.entry.pose.root;
  assert.ok(root);
  for (const prepare of [
    () =>
      AutoMovieMotionHumanBase.kneelDown(kneeling, { ...props, lead: "right" }),
    () =>
      AutoMovieMotionHumanBase.kneelDown(dwelled, { ...props, lead: "right" }),
    () =>
      AutoMovieMotionHumanBase.kneelDown(
        {
          ...dwelled,
          entry: {
            ...dwelled.entry,
            supports: dwelled.entry.supports.filter(
              ({ kind }) => kind === "plant",
            ),
          },
        },
        props,
      ),
    () =>
      AutoMovieMotionHumanBase.kneelDown(
        {
          ...dwelled,
          entry: {
            ...dwelled.entry,
            velocity: {
              ...dwelled.entry.velocity,
              linear: { x: 1, y: 0, z: 0 },
            },
          },
        },
        props,
      ),
    () =>
      AutoMovieMotionHumanBase.kneelDown(
        {
          ...dwelled,
          entry: {
            ...dwelled.entry,
            pose: {
              ...dwelled.entry.pose,
              root: {
                ...root,
                translation: {
                  ...root.translation,
                  x: root.translation.x + 0.02,
                },
              },
            },
          },
        },
        props,
      ),
    () =>
      AutoMovieMotionHumanBase.kneelDown(
        {
          ...kneeling,
          carrier: {
            name: "moving-deck",
            support: { kind: "prop", subject: "deck" },
            posture: () => kneeling.entry.posture,
            frame: () => {
              throw new Error("refuse before reading the carrier");
            },
          },
        },
        props,
      ),
  ]) {
    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, prepare);
    assert.equal(refusal?.kind, "affordance");
    assert.equal(refusal?.axis, "rise");
  }

  function checkRise(
    context: IAutoMovieMotionHumanActionContext,
    motion: IAutoMovieMotionHumanPrepared,
  ): void {
    assert.equal(motion.ends?.kind, "standing");
    assert.equal(
      motion.events.find(({ name }) => name === "kneeOff")?.time,
      0.5,
    );
    assert.equal(
      motion.events.find(({ name }) => name === "settled")?.time,
      2.25,
    );
    const bearing: IAutoMovieMotionHumanPreparedContact | undefined =
      motion.contacts.find(
        ({ part, kind }) => part === "leftLowerLeg" && kind === "bear",
      );
    assert.ok(bearing?.material);
    assert.equal(bearing.start, 0);
    assert.ok(nclose(bearing.end * motion.end, 0.5));
    assert.equal(bearing.support.kind, "ground");
    for (const part of ["leftFoot", "rightFoot"] as const)
      assert.ok(motion.contacts.some((window) =>
        window.part === part && window.kind === "plant" &&
        window.start * motion.end <= 2.25 && window.end === 1));

    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
    const opening: IAutoMovieResolvedBones = bones.map(context.entry.pose);
    const contact: IAutoMovieResolvedBones = bones.map(display(read(0.5, [])));
    const middle: IAutoMovieResolvedBones = bones.map(display(read(1.5, [])));
    const closing: IAutoMovieResolvedBones = bones.map(display(read(2.25, [])));
    for (const bone of landmarks) {
      const i: number = AutoMovieEngineBoneIndex[bone];
      assert.ok(AutoMovieEngineVector3.distance(contact[i]!.worldPosition, opening[i]!.worldPosition) <=
        AutoMovieEngineFilmTolerance.SITE);
      assert.ok(AutoMovieEngineVector3.distance(closing[i]!.worldPosition, stance[i]!.worldPosition) <=
        AutoMovieEngineFilmTolerance.SITE);
    }
    assert.ok(middle[AutoMovieEngineBoneIndex.hips]!.worldPosition.y >
      opening[AutoMovieEngineBoneIndex.hips]!.worldPosition.y);
    assert.ok(middle[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition.y >
      opening[AutoMovieEngineBoneIndex.leftLowerLeg]!.worldPosition.y);
  }
}

function descend(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 1.75, fixed: true, event: false },
      { name: "landed", length: 0.5, fixed: true, event: false },
    ],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.kneelDown(context, {
      phases,
      times: { contact: "landed", settled: "landed" },
      knees: "one",
      lead: "left",
    }),
    parts: [],
  });
}

function dwell(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "dwell", length: 0.75, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.kneel(context, { phases }),
    parts: [],
  });
}

function rise(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanPrepared {
  const props = riseProps(context);
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases: props.phases,
    base: AutoMovieMotionHumanBase.kneelDown(context, props),
    parts: [],
  });
}

function riseProps(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanBase.IKneelDown<"hold" | "release" | "stood"> {
  return {
    phases: AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "hold", length: 0.5, fixed: true, event: false },
        { name: "release", length: 1.75, fixed: true, event: false },
        { name: "stood", length: 0.5, fixed: true, event: false },
      ],
    }),
    times: { contact: "release", settled: "stood" },
    knees: "one",
    lead: "left",
    rise: true,
  };
}
