import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineBoneIndex } from "../AutoMovieEngineBoneIndex";
import { AutoMovieEngineKinematics } from "../AutoMovieEngineKinematics";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { preparePoseOverlay } from "./preparePoseOverlay";
import { prepareSkeletonRig } from "./prepareSkeletonRig";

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

function overlay(
  onRange?: () => void,
): IAutoMovieSkeletonPoseResolution.IOverlayReader {
  const skeleton: IAutoMovieSkeleton = {
    id: "overlay",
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
    AutoMovieEngineKinematics.indexSkeletonTopology(skeleton),
  );
  return preparePoseOverlay(
    {
      ...rig,
      tables: {
        ...rig.tables,
        get spans(): Int32Array {
          onRange?.();
          return rig.tables.spans;
        },
      },
    },
    { skeleton: skeleton.id, root: null, joints: [] },
    ["jaw"],
  );
}

function point(actual: IAutoMovieVector3, x: number, z: number): void {
  // The two one-metre vertical links leave every yaw edit at a height of 2 m.
  for (const difference of [actual.x - x, actual.y - 2, actual.z - z])
    assert.ok(Math.abs(difference) <= 1e-12);
}

test("binds overlapping edit ranges once while admitting each candidate in order", () => {
  let ranges: number = 0;
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader = overlay(() => {
    ++ranges;
  });
  const jaw: number = AutoMovieEngineBoneIndex.jaw;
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
  const reader: IAutoMovieSkeletonPoseResolution.IOverlayReader = overlay();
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
