import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { gltfHumanoidBones } from "./gltfHumanoidBones";

describe("gltfHumanoidBones", (): void => {
  test("takes the first eligible joint name per slot in node order across skin inventories", (): void => {
    assert.deepEqual(
      gltfHumanoidBones(
        [{ name: "Hips" }, { name: "Spine" }, { name: "pelvis" }, { name: "Spine" }, { name: "UnmappedCloth" }, {}],
        [{ joints: [5, 3, 4] }, { joints: [2, 1] }],
      ),
      // Node 0 is no joint; node 3 repeats the spine slot; nodes 4 and 5 map to no slot.
      [
        { bone: "spine", node: 1 },
        { bone: "hips", node: 2 },
      ],
    );
  });

  test("maps nothing without skins and refuses malformed skin or node records", (): void => {
    assert.deepEqual(gltfHumanoidBones([{ name: "Hips" }], []), []);
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([], [{}]), { message: "skins[0].joints must be an array." });
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([], [null]), { message: "skins[0] must be an object." });
    assert.throws((): ReturnType<typeof gltfHumanoidBones> => gltfHumanoidBones([null], [{ joints: [0] }]), { message: "nodes[0] must be an object." });
  });
});
