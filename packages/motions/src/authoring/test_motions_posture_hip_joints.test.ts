import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanPose } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * `prepareHips` reads the hip joints in world metres from the root and pelvis.
 *
 * Scenarios:
 *
 * 1. At rest at the origin the hips mirror each other across the midline.
 * 2. With pelvis angles (10, 5, -8) under a root at (1, 0.9, 2) turned 40
 *    degrees, they are the full pose's thigh origins.
 * 3. Moved by (1, 0, -2) and turned 90 degrees, each rest hip turns and
 *    translates with the root.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines reduced hip placement from root and pelvis and its agreement with a full pose.
 * @evidence contracts/development/testing.md#behavioral-verification Reads rest and flexed pelvis hips and applies a known translation and yaw, comparing to full thigh origins.
 * @evidence contracts/development/testing.md#independent-expectations Rest hips mirror across the midline. Explicit rigid translation and quarter-turn rotation give the transformed coordinates independent of the reduced reader.
 */
export async function test_motions_posture_hip_joints(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const neutral: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const readHips: ReturnType<typeof AutoMovieMotionHumanPose.prepareHips> =
    AutoMovieMotionHumanPose.prepareHips(
      motionActionContext(body, {}, { posture: neutral }),
    );
  const rest: Record<AutoMovieHumanSide, IAutoMovieVector3> = readHips(neutral);
  TestValidator.predicate(
    "the rest hips mirror each other",
    vclose(rest.left, { ...rest.right, x: -rest.right.x }, ROUNDING) &&
      rest.left.x !== rest.right.x,
  );

  const root: IAutoMovieVector3 = { x: 1, y: 0.9, z: 2 };
  const turn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(40);
  const hips: Record<AutoMovieHumanSide, IAutoMovieVector3> = readHips({
    ...neutral,
    root,
    yaw: 40,
    joints: { hips: [10, 5, -8] },
  });
  const full: IAutoMovieResolvedBones = body.poseResolution.resolveMap({
    skeleton: body.skeleton.id,
    root: AutoMovieEngineTransform.of(root, turn),
    joints: [{ bone: "hips", flexion: 10, abduction: 5, twist: -8 }],
  });
  TestValidator.predicate(
    "the full pose's thigh origins",
    vclose(
      hips.left,
      full[AutoMovieEngineBoneIndex.leftUpperLeg]!.worldPosition,
      ROUNDING,
    ) &&
      vclose(
        hips.right,
        full[AutoMovieEngineBoneIndex.rightUpperLeg]!.worldPosition,
        ROUNDING,
      ),
  );

  const moved: IAutoMovieVector3 = { x: 1, y: 0, z: -2 };
  const carried: Record<AutoMovieHumanSide, IAutoMovieVector3> = readHips({
    ...neutral,
    root: moved,
    yaw: 90,
  });
  TestValidator.predicate(
    "rigid with the root",
    (["left", "right"] satisfies AutoMovieHumanSide[]).every(
      (side: AutoMovieHumanSide): boolean =>
        vclose(
          carried[side],
          {
            x: moved.x + rest[side].z,
            y: moved.y + rest[side].y,
            z: moved.z - rest[side].x,
          },
          1e-9,
        ),
    ),
  );
}

/** Rounding of a short forward-kinematics chain, metres. */
const ROUNDING: number = 1e-12;
