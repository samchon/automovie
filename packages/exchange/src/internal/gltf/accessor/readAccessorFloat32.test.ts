import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { packAccessors } from "../../test/ingest/packAccessors";
import { readAccessorFloat32 } from "./readAccessorFloat32";
import { readAccessorUint32 } from "./readAccessorUint32";

describe("readAccessor typed-array fast paths", (): void => {
  test("decodes packed floats, normalized bytes and unsigned integers", (): void => {
    const source = packAccessors([
      { type: "VEC3", componentType: 5126, values: [1.5, -2.25, 0.125, 4, 5, 6] },
      { type: "VEC2", componentType: 5121, normalized: true, values: [0, 255, 128, 64] },
      { type: "SCALAR", componentType: 5121, values: [0, 1, 2, 255] },
      { type: "SCALAR", componentType: 5123, values: [0, 1024, 65535] },
    ]);
    assert.deepEqual(readAccessorFloat32(source, 0), Float32Array.of(1.5, -2.25, 0.125, 4, 5, 6));
    assert.deepEqual(readAccessorFloat32(source, 1), Float32Array.of(0, 1, 128 / 255, 64 / 255));
    assert.deepEqual(readAccessorUint32(source, 2), Uint32Array.of(0, 1, 2, 255));
    assert.deepEqual(readAccessorUint32(source, 3), Uint32Array.of(0, 1024, 65535));
  });

  const scalar = { type: "SCALAR", count: 2, componentType: 5126, bufferView: 0 };
  const expected = Float32Array.of(1.5, -2.25);

  test("skips interleaved FLOAT padding", (): void => {
    const payload = new Uint8Array(12);
    const view = new DataView(payload.buffer);
    view.setFloat32(0, 1.5, true);
    view.setFloat32(4, 99, true);
    view.setFloat32(8, -2.25, true);
    assert.deepEqual(readAccessorFloat32({
      accessors: [scalar],
      bufferViews: [{ buffer: 0, byteStride: 8, byteLength: 12 }],
      payloads: [payload],
    }, 0), expected);
  });

  test("applies a sparse FLOAT replacement to an aligned base", (): void => {
    const payload = new Uint8Array(16);
    const view = new DataView(payload.buffer);
    view.setFloat32(0, 1.5, true);
    view.setFloat32(4, 99, true);
    view.setUint8(8, 1);
    view.setFloat32(12, -2.25, true);
    assert.deepEqual(readAccessorFloat32({
      accessors: [{
        ...scalar,
        sparse: {
          count: 1,
          indices: { bufferView: 1, componentType: 5121 },
          values: { bufferView: 2 },
        },
      }],
      bufferViews: [
        { buffer: 0, byteLength: 8 },
        { buffer: 0, byteOffset: 8, byteLength: 1 },
        { buffer: 0, byteOffset: 12, byteLength: 4 },
      ],
      payloads: [payload],
    }, 0), expected);
  });

  test("reads an aligned file offset from an unaligned borrowed byte slice", (): void => {
    const payload = new Uint8Array(9).subarray(1);
    const view = new DataView(payload.buffer, payload.byteOffset);
    view.setFloat32(0, 1.5, true);
    view.setFloat32(4, -2.25, true);
    assert.deepEqual(readAccessorFloat32({
      accessors: [scalar],
      bufferViews: [{ buffer: 0, byteLength: 8 }],
      payloads: [payload],
    }, 0), expected);
  });
});
