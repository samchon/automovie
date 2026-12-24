import assert from "node:assert/strict";
import type { IAutoMovieBone, IAutoMovieSkeleton, IAutoMovieTransform } from "@automovie/interface";
import { describe, test } from "vitest";

import { settleGltfSkeleton } from "./settleGltfSkeleton";

function rest(x: number, w: number = 1): IAutoMovieTransform {
  return { translation: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w }, scale: { x: 1, y: 1, z: 1 } };
}

function joint(bone: IAutoMovieBone["bone"], parent: IAutoMovieBone["parent"], transform: IAutoMovieTransform = rest(1)): IAutoMovieBone {
  return { bone, parent, rest: transform, constraint: null };
}

/** The settled parent of each joint, and the joints that were told. */
function settle(bones: IAutoMovieBone[]): { parents: unknown[]; told: string[]; skeleton: IAutoMovieSkeleton } {
  const told: string[] = [];
  const skeleton: IAutoMovieSkeleton = settleGltfSkeleton({ id: "rig", bones }, (name: string): void => { told.push(name); });
  return { parents: skeleton.bones.map(({ bone, parent }: IAutoMovieBone): unknown => [bone, parent]), told, skeleton };
}

describe("settleGltfSkeleton", (): void => {
  test("keeps the joints of a tree", (): void => {
    const bones: IAutoMovieBone[] = [joint("hips", null), joint("spine", "hips"), joint("head", "spine")];
    const { skeleton, told } = settle(bones);
    assert.deepEqual(told, []);
    for (const [index, bone] of bones.entries()) assert.equal(skeleton.bones[index], bone);
  });

  test("writes the first joint of a name and hangs an orphan from the root", (): void => {
    const { parents, told, skeleton } = settle([
      joint("hips", null, rest(1)), joint("hips", null, rest(2)), joint("head", "neck"),
    ]);
    assert.deepEqual(parents, [["hips", null], ["head", null]]);
    assert.equal(skeleton.bones[0]!.rest.translation.x, 1);
    assert.deepEqual(told, ["hips", "head"]);
  });

  test("opens a ring once, at the joint that closes it", (): void => {
    // From the hips the walk reaches the spine, whose parent it has already seen.
    const { parents, told } = settle([joint("hips", "spine"), joint("spine", "hips"), joint("head", "hips"), joint("neck", "neck")]);
    assert.deepEqual(parents, [["hips", "spine"], ["spine", null], ["head", "hips"], ["neck", null]]);
    assert.deepEqual(told, ["spine", "neck"]);
  });

  test("writes a joint whose rotation has no direction unturned at its place", (): void => {
    const { skeleton, told } = settle([joint("hips", null, rest(3, 0))]);
    assert.deepEqual(told, ["hips"]);
    assert.deepEqual(skeleton.bones[0]!.rest, rest(3));
  });
});
