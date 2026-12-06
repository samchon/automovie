import { Document, type Accessor } from "@gltf-transform/core";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { accessorValues } from "./accessorValues";

describe("accessorValues", (): void => {
  test("decodes signed and unsigned normalized components in authored order", (): void => {
    const document: Document = new Document();
    const signed: Accessor = document
      .createAccessor()
      .setType("VEC2")
      .setArray(new Int8Array([-128, 0, 127, -127]))
      .setNormalized(true);
    const unsigned: Accessor = document
      .createAccessor()
      .setType("SCALAR")
      .setArray(new Uint16Array([0, 32768, 65535]))
      .setNormalized(true);
    // A signed normalized component clamps -128 to -1.
    assert.deepEqual(accessorValues(signed), [-1, 0, 1, -1]);
    assert.deepEqual(accessorValues(unsigned), [0, 32768 / 65535, 1]);
  });

  test("copies unscaled components verbatim into an independent array", (): void => {
    const document: Document = new Document();
    const authored: Int16Array = new Int16Array([-32768, 500]);
    const values: number[] | null = accessorValues(document.createAccessor().setType("VEC2").setArray(authored));
    assert.deepEqual(values, [-32768, 500]);
    authored[0] = 9;
    assert.deepEqual(values, [-32768, 500]);
    assert.deepEqual(accessorValues(document.createAccessor().setArray(new Float32Array([0.5, -2]))), [0.5, -2]);
  });

  test("reads an accessor without storage as no values", (): void => {
    assert.equal(accessorValues(new Document().createAccessor()), null);
  });
});
