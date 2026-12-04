import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import type {
  IAutoMovieBone,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { qclose } from "../../../../test/src/features/internal/qclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/** Rounding of a few rotations and sums. */
const ROUNDING: number = 1e-12;

/** A rest transform of the given offset. */
function restAt(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** A bone with no authored constraint. */
function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  rest: IAutoMovieTransform,
): IAutoMovieBone {
  return { bone: name, parent, rest, constraint: null };
}

/** Hips at 1 m, a spine 0.5 m above, an upper arm 0.2 m to its side. */
const SKELETON: IAutoMovieSkeleton = {
  id: "skeleton",
  bones: [
    bone("hips", null, restAt(0, 1, 0)),
    bone("spine", "hips", restAt(0, 0.5, 0)),
    bone("leftUpperArm", "spine", restAt(0.2, 0, 0)),
  ],
};

export function test_engine_kinematics_resolve_pose(): void {
  const rig: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  const hips: number = AutoMovieEngineBoneIndex.hips;
  const spine: number = AutoMovieEngineBoneIndex.spine;
  const upperArm: number = AutoMovieEngineBoneIndex.leftUpperArm;
  const rest: IAutoMovieResolvedBones = rig.resolveMap(pose(null, []));
  assert.ok(
    vclose(rest[hips]!.worldPosition, { x: 0, y: 1, z: 0 }, ROUNDING) &&
    vclose(rest[spine]!.worldPosition, { x: 0, y: 1.5, z: 0 }, ROUNDING) &&
    vclose(rest[upperArm]!.worldPosition, { x: 0.2, y: 1.5, z: 0 }, ROUNDING),
    "rest offsets add",
  );
  const shifted: IAutoMovieResolvedBones = rig.resolveMap(
    pose(restAt(1, 0, 0), []),
  );
  assert.ok(
    vclose(shifted[hips]!.worldPosition, { x: 1, y: 1, z: 0 }, ROUNDING) &&
    vclose(shifted[upperArm]!.worldPosition, { x: 1.2, y: 1.5, z: 0 }, ROUNDING),
    "a root translation",
  );
  const twisted: IAutoMovieResolvedBones = rig.resolveMap(
    pose(null, [{ bone: "spine", flexion: null, abduction: null, twist: 90 }]),
  );
  assert.ok(
    vclose(twisted[upperArm]!.worldPosition, { x: 0, y: 1.5, z: -0.2 }, ROUNDING),
    "a parent twist swings its child",
  );
  const orphan: IAutoMovieSkeleton = {
    id: "orphan",
    bones: [
      bone("hips", null, restAt(0, 0, 0)),
      bone("leftHand", "leftLowerArm", restAt(0, 0, 0)),
    ],
  };
  const rootless: IAutoMovieSkeleton = {
    id: "rootless",
    bones: [bone("spine", "hips", restAt(0, 0, 0))],
  };
  assert.deepEqual(
    [
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(orphan)
        .resolve({ skeleton: orphan.id, root: null, joints: [] })
        .map((entry: IAutoMovieResolvedBone): string => entry.bone),
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(rootless).resolve({ skeleton: rootless.id, root: null, joints: [] }).length,
],
    [["hips"], 0],
    "an orphan and a rootless skeleton",
  );
  const arm: IAutoMoviePose = pose(null, [
    { bone: "leftUpperArm", flexion: 40, abduction: null, twist: null },
  ]);
  const humanoid: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(
      SKELETON,
      AutoMovieEngineHumanoidJointAxes,
    );
  assert.ok(
    qclose(humanoid.resolveMap(arm)[upperArm]!.localRotation, { x: 0, y: Math.sin(Math.PI / 9), z: 0, w: Math.cos(Math.PI / 9) }, ROUNDING) &&
    qclose(rig.resolveMap(arm)[upperArm]!.localRotation, { x: Math.sin(Math.PI / 9), y: 0, z: 0, w: Math.cos(Math.PI / 9) }, ROUNDING),
    "axes about Y with the table, about X without",
  );

  const demand: IAutoMovieSkeletonPoseResolution.IBoneDemand = rig.prepareBones(
    ["hips"],
  );
  let nested: IAutoMovieResolvedBone | undefined;
  const enclosing: IAutoMoviePose = {
    skeleton: SKELETON.id,
    get root(): IAutoMovieTransform {
      [nested] = demand.resolve(pose(restAt(-2, 0, 0), []));
      return restAt(3, 0, 0);
    },
    joints: [],
  };
  const [outer] = demand.resolve(enclosing);
  assert.ok(
    nested !== undefined &&
    vclose(nested.worldPosition, { x: -2, y: 1, z: 0 }, ROUNDING) &&
    vclose(outer!.worldPosition, { x: 3, y: 1, z: 0 }, ROUNDING),
    "nested and enclosing resolutions retain their own world origins",
  );

  const reading: IAutoMovieSkeletonPoseResolution.IReading = rig.read(
    pose(null, []),
  );
  const other: IAutoMovieSkeletonPoseResolution.IRig =
    AutoMovieEngineSkeletonPose.prepareSkeletonPoseResolution(SKELETON);
  assert.ok(
    vclose(demand.read(reading)[hips]!.worldPosition, { x: 0, y: 1, z: 0 }, ROUNDING),
    "a demand reads its original rig's captured root",
  );
  assert.ok(
    AutoMovieEngineSkeletonPose.prepareAdmitPreparedSkeletonPoseSource(rig)(arm) &&
    !AutoMovieEngineSkeletonPose.prepareAdmitPreparedSkeletonPoseSource({
        ...rig,
    })(arm),
    "ordered admission is available only for the original prepared rig",
  );
  assert.throws(
    () => AutoMovieEngineSkeletonPose.preparedSkeletonRest({ ...rig }),
    "a copied rig cannot issue native rest data",
  );
  assert.throws(
    () => demand.read(other.read(pose(null, []))),
    "an equivalent rig cannot lend a reading",
  );
  assert.throws(() => demand.read({ ...reading }), "a copied reading cannot lend native frames");
}

/** A pose of the skeleton with the given root and joints. */
function pose(
  root: IAutoMovieTransform | null,
  joints: IAutoMoviePose["joints"],
): IAutoMoviePose {
  return { skeleton: "skeleton", root, joints };
}
