import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionAirborneRotation,
  AutoMovieEnginePhysicalInertiaTensor,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBodyMomentum,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IHumanFixture } from "../../../../tooling/test-runner/src/support/engine/fixtures/IHumanFixture";
import { humanFixture } from "../../../../tooling/test-runner/src/support/human/fixtures/humanFixture";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Prepare and read a segmental mass snapshot of the average adult rig.
 *
 * Scenarios:
 *
 * 1. The model prepared from the rig agrees with the model from the skeleton.
 * 2. Segment i at (i, 0, 0) gives a centre of x = sum m_i i / M.
 * 3. The snapshot lists the segment bones in order. For two articulated poses,
 *    its centres, tensor and momentum over 0.1 s agree with the raw-model paths.
 * 4. Raw and snapshotted mass give the same stationary airborne history.
 *    Editing the source segment point leaves the snapshot's centre unchanged.
 * 5. Applying [[1,2,3],[4,5,6],[7,8,9]] to (1, 0, -1) gives (-2, -2, -2).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers mass setup from a rig, weighted segment readings, prepared and direct operations, and tensor application.
 * @evidence contracts/development/testing.md#behavioral-verification Builds the stock model and two resolved poses, then exercises the direct and prepared mass, centre, part, inertia and momentum readers. It edits a source segment after preparing its snapshot.
 * @evidence contracts/development/testing.md#independent-expectations The profile supplies segment masses for an independently accumulated index-weighted mean. Multiplying the written tensor by (1, 0, -1) gives (-2, -2, -2). Prepared and direct agreement is a separate consistency check.
 */
export async function test_engine_kinematics_mass_model(): Promise<void> {
  const body: IHumanFixture = await humanFixture("m-average");
  const rig = AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
    body.skeleton,
  );
  const model: IAutoMovieResolveCenterOfMass.IModel =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMass(
      body.skeleton,
      body.profile,
    );
  const A: IAutoMovieResolvedBones = rig.resolveMap({
    skeleton: body.skeleton.id,
    root: null,
    joints: [
      { bone: "leftUpperArm", flexion: 40, abduction: null, twist: null },
    ],
  });
  const B: IAutoMovieResolvedBones = rig.resolveMap({
    skeleton: body.skeleton.id,
    root: null,
    joints: [
      { bone: "leftUpperArm", flexion: 40, abduction: null, twist: null },
      { bone: "rightUpperLeg", flexion: 30, abduction: null, twist: null },
    ],
  });

  // 1.
  const fromRig: IAutoMovieResolveCenterOfMass.IModel =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFromRig(
      rig,
      body.profile,
    );
  TestValidator.predicate(
    "from rig",
    fromRig.mass === model.mass &&
      fromRig.segments.length === model.segments.length &&
      fromRig.segments.every((s, i: number): boolean => {
        const t = model.segments[i]!;
        return (
          s.bone === t.bone &&
          Math.hypot(
            s.point.x - t.point.x,
            s.point.y - t.point.y,
            s.point.z - t.point.z,
          ) <= 1e-12
        );
      }),
  );

  // 2.
  const weighted: number =
    model.segments.reduce(
      (sum: number, s, i: number): number => sum + s.mass * i,
      0,
    ) / model.mass;
  const mean: IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMean(model)(
      (_s, i: number) => ({ x: i, y: 0, z: 0 }),
    );
  TestValidator.predicate(
    "mean",
    Math.abs(mean.x - weighted) <= 1e-12 && mean.y === 0 && mean.z === 0,
  );

  // 3.
  const prepared: AutoMovieEngineKinematics.IPreparedMassModel =
    AutoMovieEngineKinematics.prepareAutoMovieMassModel(model);
  TestValidator.equals("bones in first-segment order", prepared.bones, [
    ...new Set(model.segments.map((segment) => segment.bone)),
  ]);
  const place =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
  const centre: IAutoMovieVector3 = place(A);
  const before: AutoMovieEngineKinematics.IPosedBody = prepared.pose(A);
  const after: AutoMovieEngineKinematics.IPosedBody = prepared.pose(B);
  TestValidator.predicate("place", vclose(prepared.place(A), centre, 1e-12));
  TestValidator.predicate("posed centre", vclose(before.centre, centre, 1e-12));

  const inertia = AutoMovieEnginePhysicalInertiaTensor.prepareCompute(
    prepared.model.segments,
  );
  const tensor: number[][] = inertia(before.parts, before.centre);
  const rawTensor: number[][] =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumInertia(model)(A);
  TestValidator.predicate(
    "inertia",
    tensor.every((row, i) =>
      row.every((value, j) => Math.abs(value - rawTensor[i]![j]!) <= 1e-12),
    ),
  );
  const between =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentumBetween(
      prepared.model,
    );
  const duration: number = 0.1;
  const momentum: IAutoMovieBodyMomentum = between(before, after, duration);
  const rawMomentum: IAutoMovieBodyMomentum =
    AutoMovieEngineKinematics.prepareResolveAutoMovieMomentum(model)(
      A,
      B,
      duration,
    );
  TestValidator.predicate(
    "momentum",
    vclose(momentum.centre, rawMomentum.centre, 1e-12) &&
      vclose(momentum.velocity, rawMomentum.velocity, 1e-12) &&
      vclose(momentum.linear, rawMomentum.linear, 1e-12) &&
      vclose(momentum.angular, rawMomentum.angular, 1e-12),
  );

  // 4.
  function fixedShape(): IAutoMovieResolvedBones {
    return A;
  }
  const raw = AutoMovieEngineMotionAirborneRotation.prepareHistory(
    model,
    fixedShape,
  );
  const owned = AutoMovieEngineMotionAirborneRotation.prepareHistory(
    prepared,
    fixedShape,
  );
  const expected: ReturnType<typeof raw> = raw(0.5);
  const current: ReturnType<typeof owned> = owned(0.5);
  TestValidator.predicate(
    "authored and prepared mass agree for the fixed shape",
    vclose(current.inertia.moments, expected.inertia.moments, 1e-10) &&
      qclose(current.inertia.rotation, expected.inertia.rotation, 1e-10) &&
      vclose(current.relative, { x: 0, y: 0, z: 0 }, 1e-10),
  );
  const originalPointX: number = model.segments[0]!.point.x;
  model.segments[0]!.point.x += 1;
  TestValidator.predicate(
    "an edited source point leaves the prepared centre intact",
    vclose(prepared.place(A), centre, 1e-12) &&
      prepared.model.segments[0]!.point.x === originalPointX,
  );

  // 5.
  TestValidator.predicate(
    "apply",
    vclose(
      AutoMovieEngineKinematics.prepareApplyAutoMovieMomentumTensor([
        [1, 2, 3],
        [4, 5, 6],
        [7, 8, 9],
      ])({ x: 1, y: 0, z: -1 }),
      { x: -2, y: -2, z: -2 },
      1e-12,
    ),
  );
}
