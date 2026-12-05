import { Document, type Accessor, type Node } from "@gltf-transform/core";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { accessorValues } from "./accessorValues";
import { readGltfNodeTransform } from "./readGltfNodeTransform";

describe("parsed glTF values", (): void => {
  test("decodes signed and unsigned normalized components in authored order", (): void => {
    const document: Document = new Document();
    const signed: Accessor = document.createAccessor()
      .setType("VEC2")
      .setArray(new Int8Array([-128, 0, 127, -127]))
      .setNormalized(true);
    const unsigned: Accessor = document.createAccessor()
      .setType("SCALAR")
      .setArray(new Uint16Array([0, 32768, 65535]))
      .setNormalized(true);
    assert.deepEqual(accessorValues(signed), [-1, 0, 1, -1]);
    assert.deepEqual(accessorValues(unsigned), [0, 32768 / 65535, 1]);
  });

  test("leaves unscaled integer components verbatim in an independent array", (): void => {
    const document: Document = new Document();
    assert.equal(accessorValues(document.createAccessor()), null);
    const authored: Int16Array = new Int16Array([-32768, 500]);
    const accessor: Accessor = document.createAccessor().setType("VEC2").setArray(authored);
    const values: number[] | null = accessorValues(accessor);
    assert.deepEqual(values, [-32768, 500]);
    authored[0] = 9;
    assert.deepEqual(values, [-32768, 500]);
  });

  test("reads only the local transform without applying the parent", (): void => {
    const document: Document = new Document();
    const parent: Node = document.createNode().setTranslation([10, 20, 30]);
    const child: Node = document.createNode()
      .setTranslation([1, -2, 3])
      .setRotation([0, 1, 0, 0])
      .setScale([2, 3, 4]);
    parent.addChild(child);
    assert.deepEqual(readGltfNodeTransform(child), {
      translation: { x: 1, y: -2, z: 3 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      scale: { x: 2, y: 3, z: 4 },
    });
  });
});
