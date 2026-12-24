import assert from "node:assert/strict";
import type { IAutoMovieRigJoint, IAutoMovieSkinRig } from "@automovie/interface";
import { describe, test } from "vitest";

import { createSkinRig } from "../../test/export/createSkinRig";
import { settleGltfRig } from "./settleGltfRig";

/** The settled parent of each link, and the links that were told. */
function settle(skin: IAutoMovieSkinRig): { parents: unknown[]; told: string[]; joints: readonly IAutoMovieRigJoint[] } {
  const told: string[] = [];
  const { rig } = settleGltfRig(skin, (name) => { told.push(name); });
  const joints: readonly IAutoMovieRigJoint[] = rig.joints!;
  const parents = rig.links.map(({ id }) => [id, joints.find(({ child }) => child === id)?.parent ?? null]);
  return { parents, told, joints };
}

describe("settleGltfRig", (): void => {
  test("keeps the links of a tree", (): void => {
    const skin = createSkinRig([["frame", null, 0], ["fork", "frame", 1], ["wheel", "fork", 1]]);
    assert.deepEqual(settleGltfRig(skin, assert.fail), skin);
  });

  test("writes the first of two and hangs what is loose from the root", (): void => {
    const skin = createSkinRig([["frame", null, 0], ["wheel", "frame", 1], ["wheel", "frame", 2], ["lamp", "bar", 1], ["bell", null, 1]]);
    const { parents, told, joints } = settle(skin);
    assert.deepEqual(parents, [["frame", null], ["wheel", "frame"], ["lamp", "frame"], ["bell", "frame"]]);
    assert.equal(joints[0]!.frame.position.x, 1);
    // The link and the joint of the second wheel are both told.
    assert.deepEqual(told, ["wheel", "wheel", "lamp", "bell"]);
  });

  test("opens a ring once, at the link that closes it", (): void => {
    const { parents, told } = settle(createSkinRig([["frame", null, 0], ["a", "b", 1], ["b", "a", 1], ["c", "c", 1]]));
    assert.deepEqual(parents, [["frame", null], ["a", "b"], ["b", "frame"], ["c", "frame"]]);
    assert.deepEqual(told, ["b", "c"]);
  });

  test("takes the first link as the root where every one hangs from another", (): void => {
    const { parents, told } = settle(createSkinRig([["a", "b", 1], ["b", "a", 1]]));
    assert.deepEqual(parents, [["a", null], ["b", "a"]]);
    assert.deepEqual(told, ["a"]);
  });

  test("writes a link whose rotation has no direction unturned at its place", (): void => {
    const skin = createSkinRig([["frame", null, 0], ["wheel", "frame", 3]]);
    const [joint] = skin.rig.joints!;
    const { joints, told } = settle({ ...skin, rig: { ...skin.rig, joints: [
      { ...joint!, frame: { position: joint!.frame.position, rotation: { x: 0, y: 0, z: 0, w: 0 } } },
    ] } });
    assert.deepEqual(told, ["wheel"]);
    assert.deepEqual(joints, [joint]);
  });
});
