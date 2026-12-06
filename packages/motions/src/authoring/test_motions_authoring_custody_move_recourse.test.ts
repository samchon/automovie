import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * A held path recruits the same first viable recourse as an empty hand.
 *
 * Scenarios:
 *
 * 1. The first key is below standing reach. An empty ladder refuses it.
 * 2. The lower rung closes that key and the root returns by the upright
 *    instant while the lead hand keeps its prop.
 */
export async function test_motions_authoring_custody_move_recourse(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const bones = body.poseResolution.resolveMap(standing.entry.pose);
  const shoulder = bones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
  const grip = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip")(
    standing.entry.pose,
  );
  const neutral: IAutoMovieRigidTransform = {
    position: grip.point,
    rotation: bones[AutoMovieEngineBoneIndex.rightHand]!.worldRotation,
  };
  const prop: IAutoMovieMotionHumanProp = {
    subject: "load",
    frame: neutral,
    points: {},
    shapes: [],
    affordances: [],
  };
  const context = motionActionContext(
    body,
    {},
    {
      props: [prop],
      holds: { right: prop.subject },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "approach", length: 2, fixed: true },
      { name: "low", length: 2, fixed: true },
      { name: "raised", length: 1, fixed: true },
    ],
  });
  const low: IAutoMovieRigidTransform = {
    position: { x: shoulder.x, y: shoulder.y - 0.85, z: shoulder.z + 0.3 },
    rotation: neutral.rotation,
  };
  const props = {
    phases,
    lead: "right",
    prop: prop.subject,
    frame: {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: AutoMovieEngineQuaternion.identity(),
      },
    },
    path: [
      { time: "low", pose: low },
      { time: "raised", pose: neutral },
    ],
    upright: "raised",
  } as const;
  const refused = captureRefusal(AutoMovieMotionHumanRefusal, () =>
    AutoMovieMotionHumanCustody.move(context, { ...props, recourse: [] }),
  );
  assert.equal(refused?.kind, "reach");
  const part = AutoMovieMotionHumanCustody.move(context, {
    ...props,
    recourse: ["lower"],
  });
  const motion = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const dropped = read(phases.time("low"), [], ["root"], context.entry.posture);
  const returned = read(
    phases.time("raised"),
    [],
    ["root"],
    context.entry.posture,
  );
  assert.ok(dropped.root.y < context.entry.posture.root.y - 0.1);
  assert.ok(Math.abs(returned.root.y - context.entry.posture.root.y) < 0.001);
  assert.equal(part.holds[0]?.prop, prop.subject);
}
