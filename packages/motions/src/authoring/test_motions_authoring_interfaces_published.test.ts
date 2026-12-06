import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBearing,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * Bearing a leaned trunk assigns its predicted load to the support.
 *
 * Scenarios:
 *
 * 1. A stock performer without an upper-chest bone bears on a wall during the
 *    named hold.
 * 2. The contact load is the measured tangent of the trunk angle times the
 *    fraction of body mass supported above the legs.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the stock rig, the support window and the load's physical inputs.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the prepared bearing contact from the public command on a leaned stock performer.
 * @evidence contracts/development/testing.md#independent-expectations Measures the displayed hips-to-chest angle and subtracts leg mass from total mass to derive the expected load.
 */
export async function test_motions_authoring_interfaces_published(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {})
    .entry.posture;
  const [flexion, abduction, twist] = standing.joints.spine ?? [0, 0, 0];
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
    {
      posture: {
        ...standing,
        pitch: 20,
        joints: {
          ...standing.joints,
          spine: [flexion + 15, abduction, twist],
        },
      },
    },
  );
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    context.entry.pose,
  );
  const hips: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const chest: IAutoMovieVector3 =
    bones[AutoMovieEngineBoneIndex.chest]!.worldPosition;
  const legs: ReadonlySet<AutoMovieHumanoidBone> = new Set([
    "leftUpperLeg",
    "leftLowerLeg",
    "leftFoot",
    "leftToes",
    "rightUpperLeg",
    "rightLowerLeg",
    "rightFoot",
    "rightToes",
  ]);
  const legMass: number = body.massModel.segments.reduce(
    (sum, { bone, mass }): number => sum + (legs.has(bone) ? mass : 0),
    0,
  );
  const upperShare: number = 1 - legMass / body.massModel.mass;
  const angle: number = Math.atan2(
    Math.hypot(chest.x - hips.x, chest.z - hips.z),
    chest.y - hips.y,
  );
  const expected: number = upperShare * Math.tan(angle);
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 1, release: 0.5 },
  );
  const [contact]: readonly IAutoMovieMotionHumanPreparedContact[] =
    AutoMovieMotionHumanBearing.bear(context, {
      effector: { type: "back" },
      target: {
        type: "world",
        transform: {
          position: { x: 0, y: 1.2, z: -0.3 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      phases,
      start: "contact",
      end: "release",
      load: { type: "lean" },
    }).contacts;
  TestValidator.predicate(
    "the back bears on the wall throughout the named hold",
    contact?.part === "back" &&
      contact.kind === "bear" &&
      contact.support.kind === "ground" &&
      nclose(contact.start, 0.25) &&
      nclose(contact.end, 0.75),
  );
  TestValidator.predicate(
    `the stock chest gives the bearing load (${contact?.load} versus ${expected})`,
    bones[AutoMovieEngineBoneIndex.upperChest] === undefined &&
      expected > 0 &&
      nclose(contact?.load ?? 0, expected),
  );
}
