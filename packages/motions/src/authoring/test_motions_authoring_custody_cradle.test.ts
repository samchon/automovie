import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * The infant's nape stays on the cradling elbow during a sway.
 *
 * Scenarios:
 *
 * 1. The stock nape meets the elbow at the hold and at both sway extremes.
 * 2. A held object without a nape or crook refuses on the prop axis.
 */
export async function test_motions_authoring_custody_cradle(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const gripOf = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    "right",
    "grip",
  );
  const model = AutoMovieArchetypeInfant.create();
  const infant = AutoMovieMotionHumanObject.prop("infant", model, {
    at: gripOf(standing.entry.pose).point,
    yaw: 0,
  });
  const context = motionActionContext(
    body,
    {},
    {
      props: [infant, { ...infant, subject: "blank", affordances: [] }],
      holds: { right: infant.subject },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "settle", length: 2, fixed: true },
      { name: "rock", length: 2, fixed: true },
    ],
  });
  const props = {
    phases,
    prop: infant.subject,
    crook: "right",
    time: "rock",
    sway: { amplitude: 0.01, period: 1 },
  } as const;
  const part = AutoMovieMotionHumanCustody.cradle(context, props);
  const action = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, action);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const gripFrame = (pose: typeof context.entry.pose): IAutoMovieRigidTransform => ({
    position: gripOf(pose).point,
    rotation: body.poseResolution.resolveMap(pose)[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
  });
  const held = AutoMovieEngineRigidTransform.prepareRelative(gripFrame(context.entry.pose))(
    infant.frame,
  );
  const nape = model.affordance("nape").frame.translation;
  for (const time of [2.75, 2, 2.25, 2.75]) {
    const pose = display(read(time, [], undefined, context.entry.posture));
    const frame = AutoMovieEngineRigidTransform.prepareCompose(gripFrame(pose))(
      AutoMovieEngineRigidTransform.prepareCompose(part.contacts[0]!.inHand!(time / phases.end))(
        held,
      ),
    );
    const point = AutoMovieEngineRigidTransform.preparePoint(frame)(nape);
    const elbow = body.poseResolution.resolveMap(
      pose,
    )[AutoMovieEngineBoneIndex.rightLowerArm]!.worldPosition;
    assert.ok(
      AutoMovieEngineVector3.distance(point, elbow) <= AutoMovieEngineFilmTolerance.SITE,
    );
  }
  const blank = motionActionContext(
    body,
    {},
    {
      props: [{ ...infant, affordances: [] }],
      holds: { right: infant.subject },
    },
  );
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.cradle(blank, props),
  );
  assert.ok(refused?.kind === "affordance" && refused.axis === "prop");
}
