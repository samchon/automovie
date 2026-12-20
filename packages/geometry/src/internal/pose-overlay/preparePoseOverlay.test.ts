import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../operations/AutoMovieGeometryKinematicsOperations";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
import type { IPreparedSkeletonRig } from "../kinematics/forward-kinematics/IPreparedSkeletonRig";
import { prepareSkeletonRig } from "../kinematics/forward-kinematics/prepareSkeletonRig";
import { preparePoseOverlay } from "./preparePoseOverlay";

const SOURCE: IAutoMoviePose = { skeleton: "overlay", root: null, joints: [] };
// The canonical index of each bone a reading is looked up by.
const INDEX: Readonly<Partial<Record<AutoMovieHumanoidBone, number>>> = {
  spine: 1,
  head: 5,
  jaw: 8,
};

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
  x: number,
  y: number,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: {
      translation: { x, y, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
    constraint: null,
  };
}

function turn(name: AutoMovieHumanoidBone, degrees: number): IAutoMovieJointPose {
  return { bone: name, flexion: null, abduction: null, twist: degrees };
}

function overlayRig(onRange?: () => void): IPreparedSkeletonRig {
  const skeleton: IAutoMovieSkeleton = {
    id: SOURCE.skeleton,
    bones: [
      bone("hips", null, 0, 1),
      bone("spine", "hips", 0, 1),
      bone("head", "spine", 2, 0),
      bone("jaw", "head", 1, 0),
    ],
  };
  const rig: IPreparedSkeletonRig = prepareSkeletonRig(
    skeleton,
    undefined,
    undefined,
    indexSkeletonTopology(skeleton),
  );
  return {
    ...rig,
    tables: {
      ...rig.tables,
      get spans(): Int32Array {
        onRange?.();
        return rig.tables.spans;
      },
    },
  };
}

function point(actual: IAutoMovieVector3, x: number, z: number): void {
  // The two one-metre vertical links leave every yaw edit at a height of 2 m.
  for (const difference of [actual.x - x, actual.y - 2, actual.z - z])
    assert.ok(Math.abs(difference) <= 1e-12);
}

test("binds overlapping edit ranges once while admitting each candidate in order", () => {
  let ranges: number = 0;
  const rig: IPreparedSkeletonRig = overlayRig(() => {
    ++ranges;
  });
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader =
    preparePoseOverlay(rig, SOURCE, ["jaw"]);
  const jaw: number = INDEX.jaw!;
  // The last spine edit determines the direction of the three-metre reach.
  for (const degrees of [90, -90, 90]) {
    const shown: IAutoMovieResolvedBones = reader.resolveMap([
      turn("spine", -degrees),
      turn("head", 0),
      turn("spine", degrees),
    ]);
    point(shown[jaw]!.worldPosition, 0, degrees > 0 ? -3 : 3);
  }
  assert.equal(ranges, 1);
});

test("keeps an outer candidate through a nested read with a shorter edit layout", () => {
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader =
    preparePoseOverlay(overlayRig(), SOURCE, ["jaw"]);
  const spine: IAutoMovieJointPose = turn("spine", 90);
  const head: IAutoMovieJointPose = turn("head", 90);
  point(reader.resolve([spine, head])[0]!.worldPosition, -1, -2);
  const nested: IAutoMovieJointPose = {
    ...head,
    get twist(): number {
      point(reader.resolve([head])[0]!.worldPosition, 2, -1);
      return 90;
    },
  };
  point(reader.resolve([spine, nested])[0]!.worldPosition, -1, -2);
  point(reader.resolve([])[0]!.worldPosition, 3, 0);
});

test("returns every bone parent first when no demand is supplied", () => {
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader =
    preparePoseOverlay(overlayRig(), SOURCE);
  const shown: IAutoMovieResolvedBone[] = reader.resolve([turn("head", 90)]);

  assert.deepEqual(shown.map(({ bone }) => bone), ["hips", "spine", "head", "jaw"]);
  // A yaw at the head leaves its origin fixed and turns only its child's offset.
  point(shown[2]!.worldPosition, 2, 0);
  point(shown[3]!.worldPosition, 2, -1);
});

test("skips a fully pruned edit without converting it or composing a subtree", () => {
  let ranges: number = 0;
  const rig: IPreparedSkeletonRig = overlayRig(() => {
    ++ranges;
  });
  const head: number = INDEX.head!;
  const original: IPreparedRigJoint = rig.joints[head]!;
  const joints: IPreparedRigJoint[] = [...rig.joints];
  let admits: number = 0;
  joints[head] = {
    ...original,
    admit(...angles) {
      ++admits;
      return original.admit(...angles);
    },
  };
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader =
    preparePoseOverlay({ ...rig, joints }, SOURCE, ["spine"]);

  const shown: IAutoMovieResolvedBones = reader.resolveMap([turn("head", 90)]);

  assert.equal(admits, 0);
  assert.equal(ranges, 0);
  assert.equal(shown[head], undefined);
  point(shown[INDEX.spine!]!.worldPosition, 0, 0);
});
