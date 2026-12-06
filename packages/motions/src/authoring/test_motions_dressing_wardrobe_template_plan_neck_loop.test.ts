import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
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
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { syntheticHumanPlan } from "../../../../tooling/test-runner/src/support/motions/synthetic/syntheticHumanPlan";
import { wardrobeTemplatePlanFixtures } from "../../../../tooling/test-runner/src/support/motions/dressing/wardrobeTemplatePlanFixtures";
import { ORIGIN as IDENTITY } from "../internal/reference-frames/ORIGIN";

const { ZERO, eventTime, stagedWardrobeNeckLoop } = wardrobeTemplatePlanFixtures;

/**
 * Preserve the authored neck loop cues and transfer wear to its recipient.
 *
 * Scenarios:
 * 1. A two-handed loop lifts, seats and transfers on the authored clock.
 * 2. Zero time to descend refuses before the course is prepared.
 */
export async function test_motions_dressing_wardrobe_template_plan_neck_loop(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const recipient: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "f-small",
  );
  const partner: IAutoMovieMotionHumanActionContext = motionActionContext(
    recipient,
    {},
    { at: { x: 0, y: -0.1, z: 0.4 } },
  );
  const crown: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    partner,
    { target: { type: "site", site: "crown" } },
  )(0);
  const prop: IAutoMovieMotionHumanProp = stagedWardrobeNeckLoop(crown);
  const params: AutoMovieMotionHumanWardrobe.IPlaceOverHead = {
    prop: prop.subject,
    partner: "recipient",
    lift: 1,
    lower: 1,
    seat: 0.25,
    recover: 0.5,
  };
  const staged: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    params,
    { props: [prop] },
  );
  const phases: IAutoMovieMotionHumanPhases<"start" | "close" | "end"> =
    AutoMovieMotionHumanPhases.sequence(staged, {
      phases: [{ name: "close", length: 1, fixed: true, event: false }],
    });
  const grip: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanAuthoring.prepare(
    staged,
    {
      phases,
      base: preparedMotion.part(),
      parts: [
        AutoMovieMotionHumanCustody.share(staged, {
          phases,
          prop: prop.subject,
          frame: { type: "world", transform: IDENTITY },
          holders: [
            { side: "left", site: "holdLeft", start: "start" },
            { side: "right", site: "holdRight", start: "start" },
          ],
          path: [{ time: "start", pose: prop.frame }],
        }),
      ],
    },
  );
  const posture: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, grip)(
      0,
      grip.inputs.map(() => ({
        transform: prop.frame,
        velocity: ZERO,
        angularVelocity: ZERO,
        acceleration: ZERO,
      })),
      undefined,
      staged.entry.posture,
    );
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanWardrobe.IPlaceOverHead> =
    motionActionContext(body, params, {
      posture,
      props: [prop],
      holds: { left: prop.subject, right: prop.subject },
      partners: [
        {
          subject: params.partner,
          body: recipient,
          plan: syntheticHumanPlan({
            duration: 3,
            posture: partner.entry.posture,
          }),
        },
      ],
    });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanWardrobe.placeOverHead(context);
  assert.equal(motion.family, "dress");
  assert.equal(motion.decisive, "release");
  assert.equal(motion.end, 2.75);
  for (const [event, time] of [
    ["lifted", 1], ["placed", 2], ["release", 2.25], ["relax", 2.75],
  ] as const) assert.equal(eventTime(motion, event), time);
  const wear = motion.wears.find(
    ({ prop: subject }) => subject === prop.subject,
  );
  assert.equal(wear?.wearer, params.partner);
  assert.equal(wear?.start, 2.25 / 2.75);
  assert.equal(motion.holds.length, 0);
  assert.equal(
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanWardrobe.placeOverHead({
        ...context,
        params: { ...params, lower: 0 },
      }),
    )?.axis,
    "times",
  );
}
