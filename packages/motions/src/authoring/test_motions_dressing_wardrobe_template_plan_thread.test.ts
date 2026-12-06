import { AutoMovieArchetypeStageJacket } from "@automovie/archetypes";
import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanWardrobe,
} from "@automovie/motions";
import assert from "node:assert/strict";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";

const { CLOCK_ERROR, eventTime, stagedWardrobeShoe } = wardrobeTemplatePlanFixtures;

/**
 * Pin staged sleeve and seated footwear rows to their authored phase cues.
 *
 * Scenarios:
 * 1. Sleeve insertion and withdrawal share the aperture, with the same
 *    crossing and clearance times and no change of dress custody.
 * 2. Seated donning transfers custody at the clearance cue. The seat and
 *    opposite foot remain supported. Standing refuses both footwear rows.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Cover both sleeve directions, a timed seated shoe exchange and its standing refusals.
 * @evidence contracts/development/testing.md#behavioral-verification Call the wardrobe thread template against staged, in-memory props and seated or standing entries.
 * @evidence contracts/development/testing.md#independent-expectations The phase lengths place the crossing and custody cues, and the seat and opposite plant span the shoe exchange.
 */
export async function test_motions_dressing_wardrobe_template_plan_thread(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const posed: IAutoMovieResolvedBones =
    body.poseResolution.resolveMap(standing.entry.pose);
  const shoulder: IAutoMovieVector3 =
    posed[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
  const other: IAutoMovieVector3 =
    posed[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const jacket: IAutoMovieMotionHumanProp = AutoMovieMotionHumanObject.prop(
    "jacket",
    AutoMovieArchetypeStageJacket.create({
      id: "jacket",
      width: 0.39,
      depth: 0.3,
      length: 0.48,
      sleeveWidth: 0.19,
      sleeveLength: 0.04,
      zipTravel: 0.15,
    }),
    {
      at: {
        x: (shoulder.x + other.x) / 2,
        y: (shoulder.y + other.y) / 2 - 0.085,
        z: (shoulder.z + other.z) / 2 + 0.1,
      },
      yaw: 0,
    },
  );
  for (const kind of ["sleeveIn", "sleeveOut"] as const) {
    const params: AutoMovieMotionHumanWardrobe.IThread = {
      kind,
      prop: jacket.subject,
      side: "left",
      approach: 1,
      passage: 0.125,
      recover: 0.5,
    };
    const context = motionActionContext(body, params, { props: [jacket] });
    const motion: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.thread(
      context,
    );
    assert.equal(motion.decisive, "sleeveClear");
    assert.ok(nclose(eventTime(motion, "sleeveOpening"), 1, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "sleeveClear"), 1.125, CLOCK_ERROR));
    assert.ok(nclose(eventTime(motion, "relax"), 1.625, CLOCK_ERROR));
    assert.equal(motion.interrupts.any?.[0]?.window.start, "relax");
    assert.equal(motion.wears.length, 0);
    assert.equal(motion.holds.length, 0);
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanWardrobe.thread({
          ...context, params: { ...params, passage: 0 },
        }),
      )?.axis,
      "times",
    );
  }

  const down = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [
      { name: "lower", length: 3.2, fixed: true, event: false },
      // Allow the hands to reach the thighs after the seat makes contact.
      { name: "touch", length: 2.5, fixed: true, event: false },
      { name: "settle", length: 1, fixed: true, event: false },
    ],
  });
  const sit: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(standing, {
      phases: down,
      base: AutoMovieMotionHumanBase.sitDown(standing, {
        phases: down,
        times: { contact: "touch", seated: "settle" },
        seat: {
          at: {
            x: 0,
            y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
            z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
          },
          yaw: 0,
          depth: 0.45,
        },
      }),
      parts: [],
    });
  assert.ok(sit.ends);
  const posture: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
      eventTime(sit, "seated"),
      [],
      undefined,
      standing.entry.posture,
    );
  const { shoe, held } = stagedWardrobeShoe(body, posture);
  for (const kind of ["footwearOn", "footwearOff"] as const) {
    const params: AutoMovieMotionHumanWardrobe.IThread = {
      kind,
      prop: shoe.subject,
      side: "right",
      approach: 1,
      passage: 1,
      recover: 1,
    };
    const context = motionActionContext(body, params, { props: [shoe] });
    assert.equal(
      captureRefusal(AutoMovieMotionHumanRefusal, () =>
        AutoMovieMotionHumanWardrobe.thread(context),
      )?.kind,
      "base",
    );
  }
  const options: motionActionContext.IOptions = {
    posture: held,
    base: sit.ends,
    props: [shoe],
    holds: { left: shoe.subject },
    supports: sit.contacts.filter(({ end }) => end === 1),
  };
  // Keep the admitted authored clock separate from the natural-clock fit.
  // The Reach footwear case measures the same geometry and verifies its path.
  const params: AutoMovieMotionHumanWardrobe.IThread = {
    kind: "footwearOn",
    prop: shoe.subject,
    side: "right",
    approach: 2.1552,
    passage: 0.7056,
    recover: 1.34,
  };
  const clear: number = params.approach + params.passage;
  const seated = motionActionContext(body, params, options);
  const fitted: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanWardrobe.thread(
    seated,
  );
  assert.equal(fitted.decisive, "footwearWorn");
  assert.ok(
    nclose(eventTime(fitted, "footwearOpening"), params.approach, CLOCK_ERROR),
  );
  assert.ok(nclose(eventTime(fitted, "footwearWorn"), clear, CLOCK_ERROR));
  const wear = fitted.wears.find(({ prop }) => prop === shoe.subject);
  assert.equal(wear?.bone, "rightFoot");
  assert.ok(wear && nclose(wear.start * fitted.end, clear, CLOCK_ERROR));
  assert.ok(fitted.contacts.some(({ kind, start, end }) =>
    kind === "seat" && start === 0 && end === 1));
  assert.ok(fitted.contacts.some(({ part, kind, start, end }) =>
    part === "leftFoot" && kind === "plant" && start === 0 && end === 1));
}
