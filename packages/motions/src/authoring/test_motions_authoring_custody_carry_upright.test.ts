import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Carry levels a held prop's own vertical axis.
 *
 * Scenarios:
 *
 * 1. A tray with a five-degree tip is brought upright without changing its
 *    fixed rotational attachment to the wrist.
 */
export async function test_motions_authoring_custody_carry_upright(): Promise<void> {
  const body = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const entryHand = body.poseResolution.resolveMap(
    standing.entry.pose,
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const tipped = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
    5,
  );
  const context = motionActionContext(
    body,
    {},
    {
      props: [
        {
          subject: "tray",
          points: {},
          shapes: [],
          frame: { position: entryHand.worldPosition, rotation: tipped },
        },
      ],
      holds: { right: "tray" },
    },
  );
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "carry", length: 1, fixed: true }],
  });
  const part = AutoMovieMotionHumanCustody.carry(context, {
    phases,
    prop: "tray",
    sides: ["right"],
    orientation: "upright",
    start: "start",
    end: "end",
  });
  const plan = AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [part],
  });
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, plan)(
    0.5,
    [],
    undefined,
    context.entry.posture,
  );
  const shown = body.poseResolution.resolveMap(
    AutoMovieMotionHumanPosture.prepareDisplay(body)(posture),
  )[AutoMovieEngineBoneIndex.rightHand]!;
  const offset = AutoMovieEngineQuaternion.multiply(
    AutoMovieEngineQuaternion.inverse(entryHand.worldRotation),
    tipped,
  );
  const up = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(shown.worldRotation, offset),
    { x: 0, y: 1, z: 0 },
  );
  assert.ok(AutoMovieEngineVector3.distance(up, { x: 0, y: 1, z: 0 }) < 0.001);
}
