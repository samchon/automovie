import type {
  AutoMovieHumanoidBone,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyBonesByIndex } from "./softBodyBonesByIndex";

function bone(name: AutoMovieHumanoidBone, y: number): IAutoMovieResolvedBone {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  return {
    bone: name,
    localRotation: identity,
    worldPosition: { x: 0, y, z: 0 },
    worldRotation: identity,
  };
}

test("places each resolved bone at its humanoid index", () => {
  const head: IAutoMovieResolvedBone = bone("head", 1.6);
  const hips: IAutoMovieResolvedBone = bone("hips", 1);
  const arm: IAutoMovieResolvedBone = bone("leftUpperArm", 1.4);
  const indexed: IAutoMovieResolvedBones = softBodyBonesByIndex([head, arm, hips]);
  // hips, spine, chest, upperChest, neck, head; leftUpperArm is eleventh.
  assert.equal(indexed.length, 11);
  assert.equal(indexed[0], hips);
  assert.equal(indexed[5], head);
  assert.equal(indexed[10], arm);
  for (const at of [1, 2, 3, 4, 6, 7, 8, 9]) assert.equal(indexed[at], undefined);
});

test("indexes no bone from an empty sample", () => {
  assert.equal(softBodyBonesByIndex([]).length, 0);
});
