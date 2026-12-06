import { Document, type Node } from "@gltf-transform/core";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

describe("readGltfNodeTransform", (): void => {
  test("reads only the local transform without applying the parent", (): void => {
    const document: Document = new Document();
    const parent: Node = document.createNode().setTranslation([10, 20, 30]).setScale([5, 5, 5]);
    const child: Node = document.createNode().setTranslation([1, -2, 3]).setRotation([0, 1, 0, 0]).setScale([2, 3, 4]);
    parent.addChild(child);
    assert.deepEqual(readGltfNodeTransform(child), {
      translation: { x: 1, y: -2, z: 3 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 2, y: 3, z: 4 },
    });
  });

  test("reads an unauthored node as the identity", (): void => {
    assert.deepEqual(readGltfNodeTransform(new Document().createNode()), {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
  });
});
