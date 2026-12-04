import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAccessorSource } from "./IAccessorSource";
import { accessorElementByteLength } from "./accessorElementByteLength";
import { accessorReader } from "./accessorReader";
import { validateAccessorRange } from "./validateAccessorRange";
import { validateSparseAccessor } from "./validateSparseAccessor";

describe("glTF accessor storage", (): void => {
  test("pads each matrix column independently", (): void => {
    assert.deepEqual(
      [
        accessorElementByteLength(5121, "MAT2"),
        accessorElementByteLength(5121, "MAT3"),
        accessorElementByteLength(5123, "MAT3"),
        accessorElementByteLength(5126, "MAT3"),
        accessorElementByteLength(5121, "VEC3"),
      ],
      [8, 12, 24, 36, 3],
    );
  });

  test("admits a dense extent ending exactly at the end of a strided view", (): void => {
    const accessor = {
      bufferView: 0,
      componentType: 5123,
      type: "VEC3",
      count: 2,
      byteOffset: 1,
    };
    // Offset 1, one intervening stride of 8 and a final 6-byte vector.
    assert.doesNotThrow(() =>
      validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 8 }]),
    );
    assert.throws(
      () => validateAccessorRange(accessor, 0, [{ byteLength: 14, byteStride: 8 }]),
      /requires 15 bytes/u,
    );
    assert.throws(
      () => validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 5 }]),
      /element size 6 exceeds.*byteStride 5/u,
    );
  });

  test("checks the index and padded value extents of a sparse matrix separately", (): void => {
    const accessor = {
      componentType: 5121,
      type: "MAT2",
      count: 2,
      sparse: {
        count: 2,
        indices: { bufferView: 0, componentType: 5123, byteOffset: 1 },
        values: { bufferView: 1, byteOffset: 2 },
      },
    };
    const bounds = [{ byteLength: 5 }, { byteLength: 18 }];
    assert.doesNotThrow(() => validateSparseAccessor(accessor, 0, bounds));
    assert.throws(
      () => validateSparseAccessor(accessor, 0, [{ byteLength: 4 }, bounds[1]]),
      /sparse\.indices exceeds/u,
    );
    assert.throws(
      () => validateSparseAccessor(accessor, 0, [bounds[0], { byteLength: 17 }]),
      /sparse\.values exceeds/u,
    );
  });

  test("reads normalized little-endian components from the borrowed payload", (): void => {
    const payload: Uint8Array = new Uint8Array(17).subarray(1);
    const view: DataView = new DataView(
      payload.buffer,
      payload.byteOffset,
      payload.byteLength,
    );
    view.setUint16(6, 32768, true);
    view.setUint16(10, 65535, true);
    const source: IAccessorSource = {
      accessors: [{
        bufferView: 0,
        componentType: 5123,
        normalized: true,
        type: "VEC2",
        count: 2,
        byteOffset: 2,
      }],
      bufferViews: [{ buffer: 0, byteOffset: 2, byteLength: 14, byteStride: 6 }],
      payloads: [payload],
    };
    const read = accessorReader(source, 0, "joint weights");
    assert.equal(read(0, 1), 32768 / 65535);
    assert.equal(read(1, 0), 1);
    view.setUint16(10, 1, true);
    assert.equal(read(1, 0), 1 / 65535);
  });
});
