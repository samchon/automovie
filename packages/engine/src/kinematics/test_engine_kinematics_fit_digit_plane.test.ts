import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieFitDigitToTarget,
  IAutoMovieHumanoidSurfaces,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSkeletonTopology,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanFixture } from "../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";

/**
 * A digit fit asked a face contact (`plane`) meets the face's plane and its
 * facing, where the same target as an exact point with a normal misses the
 * facing.
 *
 * Scenarios:
 *
 * 1. On a stored body's neutral right hand, ask the index pad onto a plane 4 mm
 *    beyond the pad along a facing tilted 25 degrees from the pad's own about
 *    the finger's flexion axis, the target point 25 mm along the plane.
 * 2. With `plane`, the pad lies on the plane within 0.1 mm and faces against
 *    it within half a degree, and `residual` is that plane distance.
 * 3. Without `plane`, the same target and normal ask an exact point first,
 *    and the pad's facing misses the normal by more than with `plane`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the face contact, its two conditions and the point-first contrast.
 * @evidence contracts/development/testing.md#behavioral-verification Runs the engine's digit fit on a stored body's rig and reads the fitted pad's frame.
 * @evidence contracts/development/testing.md#independent-expectations A plane and a facing are three conditions a finger's three effective freedoms meet; the plane distance is the pad's offset from the target along the normal, and the facing error the angle between the pad's normal and the asked one.
 */
export async function test_engine_kinematics_fit_digit_plane(): Promise<void> {
  const body: IHumanFixture = await humanFixture("m-average");
  const topology: IAutoMovieSkeletonTopology =
    AutoMovieEngineKinematics.indexSkeletonTopology(body.skeleton);
  const pose: IAutoMoviePose = {
    skeleton: body.skeleton.id,
    root: null,
    joints: [],
  };
  const region: IAutoMovieHumanoidSurfaces.IFrame =
    body.surfaces.regions.indexPadRight;
  const bone: IAutoMovieResolvedBone =
    AutoMovieEngineKinematics.prepareResolvePose(
      body.skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
      topology,
      [region.bone],
    )(pose)[0]!;
  const pad: ReturnType<
    ReturnType<
      typeof AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
    >
  > =
    AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      region,
    )(bone);
  const own: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(pad.normal);
  // Tilt the facing 25 degrees about the finger's flexion axis: the right
  // hand's fingers point -X at rest and its pad faces -Y, so the axis is +Z
  // made square to the pad's normal. A pad turns about that axis by flexion;
  // it cannot roll about the finger's own length.
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.addScaled({ x: 0, y: 0, z: 1 }, own, -own.z),
  );
  const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.prepareAxisAngle(across)(25),
    own,
  );
  const inPlane: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.cross(facing, across),
  );
  const target: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineVector3.addScaled(pad.point, facing, 0.004),
    inPlane,
    0.025,
  );
  const fit: ReturnType<
    typeof AutoMovieEngineKinematics.prepareFitDigitToTarget
  > = AutoMovieEngineKinematics.prepareFitDigitToTarget({
    skeleton: body.skeleton,
    topology,
    bones: AutoMovieEngineKinematics.humanoidDigitBones("rightIndex"),
    effector: { bone: region.bone, point: region.point, normal: region.normal },
    coupling: 2 / 3,
    jointAxes: AutoMovieEngineHumanoidJointAxes,
    restFrames: AutoMovieEngineHumanoidRestFrame,
  });
  function miss(result: IAutoMovieFitDigitToTarget.IResult): number {
    return (
      (Math.acos(
        Math.min(
          1,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.normalize(result.normal),
            facing,
          ),
        ),
      ) *
        180) /
      Math.PI
    );
  }
  const face: IAutoMovieFitDigitToTarget.IResult = fit(
    pose,
    target,
    facing,
    true,
  );
  const distance: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(face.point, target),
    facing,
  );
  TestValidator.predicate(
    `the pad lies on the plane (${(distance * 1000).toFixed(4)} mm) and faces it (${miss(face).toFixed(3)} degrees)`,
    Math.abs(distance) <= 1e-4 && miss(face) <= 0.5,
  );
  TestValidator.predicate(
    "the residual is the plane distance",
    Math.abs(face.residual - Math.abs(distance)) <= 1e-12,
  );
  const point: IAutoMovieFitDigitToTarget.IResult = fit(pose, target, facing);
  TestValidator.predicate(
    `a point-first fit misses the facing more (${miss(point).toFixed(3)} degrees)`,
    miss(point) > miss(face),
  );
}
