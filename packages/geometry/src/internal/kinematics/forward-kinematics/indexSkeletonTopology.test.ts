import * as AutoMovieGeometrySkeletonBonesOperations from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieBone, IAutoMovieSkeletonTopology, IAutoMovieTransform, IAutoMovieSkeleton } from "@automovie/interface";
import { indexSkeletonTopology } from "./indexSkeletonTopology";

const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;

const REST: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function bone(
  name: IAutoMovieBone["bone"],
  parent: IAutoMovieBone["parent"],
  properties: Partial<Pick<IAutoMovieBone, "axes" | "constraint">> = {},
): IAutoMovieBone {
  return { bone: name, parent, rest: REST, constraint: null, ...properties };
}

describe("indexSkeletonTopology", () => {
  test("lists roots and children in declaration order, depth first", () => {
    const bones: IAutoMovieBone[] = [
      bone("hips", null),
      bone("leftUpperLeg", "hips"),
      bone("spine", "hips"),
      bone("chest", "spine"),
    ];
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology({
      id: "rig",
      bones,
    });
    assert.deepStrictEqual(topology.roots, [bones[0]]);
    // hips is row 0 and spine row 1 of the canonical index.
    assert.deepStrictEqual(topology.children[0], [bones[1], bones[2]]);
    assert.deepStrictEqual(topology.children[1], [bones[3]]);
    assert.deepStrictEqual(topology.reachableBones, [
      "hips",
      "leftUpperLeg",
      "spine",
      "chest",
    ]);
  });

  test("leaves out a bone whose parent is undeclared or in a cycle", () => {
    const topology: IAutoMovieSkeletonTopology = indexSkeletonTopology({
      id: "rig",
      bones: [
        bone("hips", null),
        bone("head", "neck"),
        bone("spine", "chest"),
        bone("chest", "spine"),
      ],
    });
    assert.deepStrictEqual(topology.reachableBones, ["hips"]);
  });

  test("refuses a duplicate bone before traversal", () => {
    assert.throws(
      () =>
        indexSkeletonTopology({
          id: "rig",
          bones: [bone("hips", null), bone("hips", null)],
        }),
      /duplicate bone "hips"/,
    );
  });
});

describe("indexSkeletonTopology", () => {
  test("traverses root-connected bones in parent-first order", () => {
    const skeleton: IAutoMovieSkeleton = {
      id: "addresses",
      bones: [
        bone("chest", "spine"),
        bone("spine", "hips"),
        bone("hips", null),
        bone("leftHand", "leftLowerArm"),
        bone("jaw", "head"),
        bone("head", "jaw"),
      ],
    };
    const index = indexSkeletonTopology(skeleton);
    assert.deepEqual(index.reachableBones, ["hips", "spine", "chest"]);
    assert.equal(
      index.children[BONE_INDEX.hips]?.[0]?.bone,
      "spine",
    );
    skeleton.bones.push(bone("neck", "chest"));
    assert.deepEqual(index.reachableBones, ["hips", "spine", "chest"]);
    assert.deepEqual(
      indexSkeletonTopology(skeleton).reachableBones,
      ["hips", "spine", "chest", "neck"],
    );
    assert.deepEqual(
      indexSkeletonTopology({
        id: skeleton.id,
        bones: [bone("jaw", "head"), bone("head", "jaw")],
      }).reachableBones,
      [],
    );
  });

  test("rejects a repeated bone address", () => {
    assert.throws(
      () =>
        indexSkeletonTopology({
          id: "duplicate",
          bones: [bone("hips", null), bone("hips", "hips")],
        }),
      /duplicate bone "hips"/,
    );
  });
});
