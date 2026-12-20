import { AutoMovieGeometrySkeletonBonesOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieSkeleton, IAutoMovieVector3 } from "@automovie/interface";
import { prepareResolveBoneRates } from "./prepareResolveBoneRates";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "@automovie/geometry";
const indexSkeletonTopology = SharedKinematics.indexSkeletonTopology;

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

const { hips, spine, chest } = BONE_INDEX;
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const STILL = { linear: ZERO, angular: ZERO, position: ZERO };
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const QUARTER: IAutoMovieQuaternion = {
  x: 0,
  y: 0,
  z: Math.SQRT1_2,
  w: Math.SQRT1_2,
};
const SKELETON: IAutoMovieSkeleton = {
  id: "rate",
  bones: [
    {
      bone: "hips",
      parent: null,
      rest: {
        translation: ZERO,
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
    {
      bone: "spine",
      parent: "hips",
      rest: {
        translation: ZERO,
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
    {
      bone: "chest",
      parent: "spine",
      rest: {
        translation: ZERO,
        rotation: IDENTITY,
        scale: { x: 1, y: 1, z: 1 },
      },
      constraint: null,
    },
  ],
};

function bone(
  name: IAutoMovieResolvedBone["bone"],
  y: number,
  rotation = IDENTITY,
): IAutoMovieResolvedBone {
  return {
    bone: name,
    worldPosition: { x: 0, y, z: 0 },
    worldRotation: rotation,
    localRotation: rotation,
  };
}

function fixtures(): {
  bones: IAutoMovieResolvedBones;
  local: (IAutoMovieVector3 | undefined)[];
} {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[hips] = bone("hips", 1);
  bones[spine] = bone("spine", 2, QUARTER);
  bones[chest] = bone("chest", 4, QUARTER);
  return { bones, local: bones.map(() => ZERO) };
}

function vector(
  actual: IAutoMovieVector3 | undefined,
  x: number,
  y: number,
  z: number,
): void {
  assert.ok(actual);
  assert.ok(Math.hypot(actual.x - x, actual.y - y, actual.z - z) <= 1e-12);
}

describe("prepareResolveAutoMovieBoneRates", () => {
  const prepare = (skeleton = SKELETON) =>
    prepareResolveBoneRates(
      indexSkeletonTopology(skeleton),
    );

  test("propagates world root spin and translation with caller-owned rates", () => {
    const { bones, local } = fixtures();
    const read = prepare();
    const linear = { x: 3, y: -1, z: 4 };
    const angular = { x: 0, y: 0, z: 2 };
    const root = { linear, angular, position: ZERO };
    const moving = read(bones, local, root);
    assert.ok(moving);
    for (const [slot, radius] of [
      [hips, 1],
      [spine, 2],
      [chest, 4],
    ] as const) {
      vector(moving[slot]?.linear, 3 - 2 * radius, -1, 4);
      vector(moving[slot]?.angular, 0, 0, 2);
    }
    moving[chest]!.linear.x = 99;
    moving[spine]!.angular.z = 99;
    vector(read(bones, local, root)?.[chest]?.linear, -5, -1, 4);
    vector(root.angular, 0, 0, 2);
    vector(local[spine], 0, 0, 0);
    vector(
      read(bones, local, { ...root, angular: ZERO })?.[chest]?.linear,
      3,
      -1,
      4,
    );
    vector(read(bones, local, STILL)?.[chest]?.linear, 0, 0, 0);
  });

  test("carries a body-local hinge's rate into world space at its own pivot", () => {
    const { bones, local } = fixtures();
    const read = prepare();
    local[spine] = { x: 0, y: 0, z: 3 };
    const moving = read(bones, local, STILL);
    vector(moving?.[hips]?.angular, 0, 0, 0);
    vector(moving?.[spine]?.linear, 0, 0, 0);
    vector(moving?.[chest]?.linear, -6, 0, 0);
    vector(moving?.[chest]?.angular, 0, 0, 3);
    local[spine] = { x: 4, y: 0, z: 0 };
    const localX = read(bones, local, STILL);
    vector(localX?.[spine]?.angular, 0, 4, 0);
    vector(localX?.[chest]?.angular, 0, 4, 0);
  });

  test("refuses incomplete supplied chains and accepts empty or ancestor-complete demand", () => {
    const { bones, local } = fixtures();
    const read = prepare();
    const missing = local.slice();
    delete missing[spine];
    assert.equal(read(bones, missing, STILL), undefined);
    const orphan = bones.slice();
    delete orphan[hips];
    assert.equal(read(orphan, local, STILL), undefined);
    assert.equal(
      prepare({ ...SKELETON, bones: SKELETON.bones.slice(0, 2) })(
        bones,
        local,
        STILL,
      ),
      undefined,
    );
    assert.deepEqual(read([], [], STILL), []);
    const root = bones.slice(0, hips + 1);
    const roots = read(root, local, STILL);
    assert.equal(roots?.filter(Boolean).length, 1);
    vector(roots?.[hips]?.linear, 0, 0, 0);
  });
});
