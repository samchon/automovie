import {
  AutoMovieEngineKinematics,
  AutoMovieEngineText,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

/** A transform at rest. */
const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

export function test_engine_kinematics_reachable_bone_names(): void {
  assert.deepEqual(
    names({
    id: "orphan",
    bones: [
        bone("hips", null),
        bone("spine", "hips"),
        bone("chest", "spine"),
        bone("leftHand", "leftLowerArm"),
    ],
}),
    ["chest", "hips", "spine"],
    "an orphan is unreachable",
  );
  assert.deepEqual(
    [
    names({
        id: "rootless",
        bones: [bone("spine", "hips"), bone("chest", "spine")],
    }),
    names({
        id: "cycle",
        bones: [bone("spine", "chest"), bone("chest", "spine")],
    }),
],
    [[], []],
    "no root and a cycle",
  );
  const grown: IAutoMovieSkeleton = {
    id: "grown",
    bones: [bone("hips", null)],
  };
  const snapshot = AutoMovieEngineKinematics.indexSkeletonTopology(grown);
  grown.bones.push(bone("spine", "hips"));
  assert.deepEqual(
    [snapshot.reachableBones, names(grown)],
    [["hips"], ["hips", "spine"]],
    "a snapshot and a fresh read",
  );
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.indexSkeletonTopology({
    id: "twice",
    bones: [bone("hips", null), bone("hips", "hips")],
}), 'duplicate bone "hips"'),
    "a repeated bone",
  );
}

/** A bone with no authored constraint. */
function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint: null };
}

/** The reachable names, sorted. */
function names(skeleton: IAutoMovieSkeleton): string[] {
  return [...AutoMovieEngineKinematics.indexSkeletonTopology(skeleton).reachableBones].sort(
    AutoMovieEngineText.compareCodeUnits,
  );
}
