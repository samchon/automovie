import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieSkeletonTopology,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { indexSkeletonTopology } from "./indexSkeletonTopology";

function bone(
  name: AutoMovieHumanoidBone,
  parent: AutoMovieHumanoidBone | null,
): IAutoMovieBone {
  return {
    bone: name,
    parent,
    rest: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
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
