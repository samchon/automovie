import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { gltfHumanoidBones } from "./gltfHumanoidBones";

describe("gltfHumanoidBones", (): void => {
  test("lists each slot's joints in node order across skin inventories", (): void => {
    assert.deepEqual(
      [...gltfHumanoidBones(
        [{ name: "Hips" }, { name: "Spine" }, { name: "pelvis" }, { name: "Spine" }, { name: "UnmappedCloth" }, {}],
        [{ joints: [5, 3, 4] }, { joints: [2, 1] }],
        // Below the pelvis "Spine" is a spine. Alone it could be the hips of another convention.
        [undefined, 2, undefined, 2, undefined, undefined],
      )],
      // Node 0 is no joint. Node 3 repeats the spine slot. Nodes 4 and 5 map to no slot.
      [
        ["spine", [1, 3]],
        ["hips", [2]],
      ],
    );
  });

  test("maps nothing without skins and refuses malformed skin or node records", (): void => {
    assert.equal(gltfHumanoidBones([{ name: "Hips" }], [], []).size, 0);
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([], [{}], []), { message: "skins[0].joints: It must be a list." });
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([], [null], []), { message: "skins[0]: It must be an object." });
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([null], [{ joints: [0] }], []), { message: "nodes[0]: It must be an object." });
  });
});
