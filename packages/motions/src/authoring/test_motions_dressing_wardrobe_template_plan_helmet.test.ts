import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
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

const { CLOCK_ERROR, ZERO, eventTime, stagedWardrobeHelmet } = wardrobeTemplatePlanFixtures;

/**
 * Transfer a rigid helmet from its two side grips at the authored release.
 *
 * Scenarios:
 * 1. Lift, seat and release keep their cues, and wear starts at release.
 * 2. Zero time for the descent refuses beside the admitted course.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The rigid shell starts held by both side grips and becomes worn at release.
 * @evidence contracts/development/testing.md#behavioral-verification Call the public helmet template with the displayed two-handed entry and inspect the plan.
 * @evidence contracts/development/testing.md#independent-expectations The authored phase lengths fix each cue, and the wear begins when both hands release.
 */
export async function test_motions_dressing_wardrobe_template_plan_helmet(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const neutral: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    neutral, { target: { type: "site", site: "crown" } },
  )(0);
  const helmet: IAutoMovieMotionHumanProp = stagedWardrobeHelmet(crown);
  const entry: IAutoMovieMotionHumanActionContext =
    motionActionContext(body, {}, { props: [helmet] });
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [{ name: "ready", length: 1, fixed: true, event: false }],
  });
  const grip: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(entry, {
      phases,
      base: AutoMovieMotionHumanBase.entered(entry, { phases }),
      parts: [
        AutoMovieMotionHumanCustody.share(entry, {
          phases,
          prop: helmet.subject,
          frame: { type: "world", transform: helmet.frame },
          holders: [
            { side: "left", site: "brace", start: "start" },
            { side: "right", site: "hold", start: "start" },
          ],
          path: [
            {
              time: "start",
              pose: {
                position: ZERO,
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        }),
      ],
    });
  const posture: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, grip)(
      0,
      grip.inputs.map(() => ({
        transform: helmet.frame,
        velocity: ZERO,
        angularVelocity: ZERO,
        acceleration: ZERO,
      })),
      undefined,
      entry.entry.posture,
    );
  const params: AutoMovieMotionHumanWardrobe.IHelmet = {
    prop: helmet.subject,
    lift: 2,
    lower: 1,
    seat: 0.5,
    recover: 0.5,
  };
  const context = motionActionContext(body, params, {
    posture,
    props: [helmet],
    holds: { left: helmet.subject, right: helmet.subject },
  });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanWardrobe.dressHelmet(context);
  assert.equal(motion.decisive, "release");
  for (const [event, time] of [["lifted", 2], ["placed", 3], ["release", 3.5], ["relax", 4]] as const)
    assert.ok(nclose(eventTime(motion, event), time, CLOCK_ERROR), event);
  const wear = motion.wears.find(({ prop }) => prop === helmet.subject);
  assert.equal(wear?.bone, "head");
  assert.ok(wear && nclose(wear.start * motion.end, 3.5, CLOCK_ERROR));
  assert.equal(motion.contacts.filter(({ kind }) => kind === "grip").length, 2);
  assert.equal(motion.holds.length, 0);
  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanWardrobe.dressHelmet({
        ...context, params: { ...params, lower: 0 },
      }),
    )?.axis,
    "times",
  );
}
