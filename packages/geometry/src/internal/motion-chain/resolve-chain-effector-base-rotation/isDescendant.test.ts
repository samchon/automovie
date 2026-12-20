import { AutoMovieGeometryBoneIndex } from "../../../kinematics/skeleton/AutoMovieGeometryBoneIndex";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieBone, IAutoMovieSkeletonTopology } from "@automovie/interface";

import { isDescendant } from "./isDescendant";

const bone = (name: AutoMovieHumanoidBone, parent: AutoMovieHumanoidBone | null): IAutoMovieBone => ({
  bone: name,
  parent,
  rest: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  constraint: null,
});
const bones = [
  bone("hips", null),
  bone("spine", "hips"),
  bone("leftUpperLeg", "hips"),
  bone("leftLowerLeg", "leftUpperLeg"),
];
const children: (IAutoMovieBone[] | undefined)[] = [];
for (const own of bones)
  if (own.parent !== null)
    (children[AutoMovieGeometryBoneIndex[own.parent]] ??= []).push(own);
const topology: IAutoMovieSkeletonTopology = {
  roots: [bones[0]!],
  children,
  reachableBones: bones.map((own) => own.bone),
};

describe("isDescendant", () => {
  test("finds a direct child and a grandchild", () => {
    assert.equal(isDescendant(topology, "hips", "spine"), true);
    assert.equal(isDescendant(topology, "hips", "leftLowerLeg"), true);
  });

  test("refuses the bone itself, a sibling branch and an ancestor", () => {
    assert.equal(isDescendant(topology, "hips", "hips"), false);
    assert.equal(isDescendant(topology, "spine", "leftLowerLeg"), false);
    assert.equal(isDescendant(topology, "leftLowerLeg", "hips"), false);
  });
});
