import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ImportFault } from "../../fault/ImportFault";
import { readAccessor } from "./readAccessor";

/** Opens one accessor over little-endian bytes, whose views the case declares. */
function read(
  bytes: Uint8Array,
  accessor: Record<string, unknown>,
  bufferViews: Record<string, unknown>[] = [
    { buffer: 0, byteLength: bytes.byteLength },
  ],
): number[] {
  return [
    ...readAccessor({ accessors: [accessor], bufferViews, payloads: [bytes] }, 0),
  ];
}

describe("readAccessor", (): void => {
  test("divides normalized integers by their maximum and clamps the lowest signed value", (): void => {
    const bytes: Uint8Array = new Uint8Array([0x80, 0x81, 0x00, 0x7f]);
    const base: Record<string, unknown> = { bufferView: 0, count: 4, type: "SCALAR" };
    assert.deepEqual(read(bytes, { ...base, componentType: 5120, normalized: true }), [-1, -1, 0, 1]);
    assert.deepEqual(read(bytes, { ...base, componentType: 5120 }), [-128, -127, 0, 127]);
    assert.deepEqual(read(new Uint8Array([0, 51, 255, 0]), { ...base, componentType: 5121, normalized: true }), [0, 0.2, 1, 0]);
    const shorts: Uint8Array = new Uint8Array([0x00, 0x80, 0xff, 0x7f]);
    assert.deepEqual(read(shorts, { ...base, count: 2, componentType: 5122, normalized: true }), [-1, 1]);
    assert.deepEqual(read(shorts, { ...base, count: 2, componentType: 5123 }), [32768, 32767]);
  });

  test("follows view offsets, element offsets and strides at any byte alignment", (): void => {
    const bytes: Uint8Array = new Uint8Array(1 + 4 + 2 * 16);
    const view: DataView = new DataView(bytes.buffer);
    [1, 2, 3, 4].forEach((value: number, index: number): void =>
      view.setFloat32(5 + Math.floor(index / 2) * 16 + (index % 2) * 4, value, true),
    );
    // The payload starts at an odd byte of its buffer.
    assert.deepEqual(
      read(
        bytes.subarray(1),
        { bufferView: 0, byteOffset: 4, componentType: 5126, count: 2, type: "VEC2" },
        [{ buffer: 0, byteLength: 36, byteStride: 16 }],
      ),
      [1, 2, 3, 4],
    );
  });

  test("decodes into the caller's array, allocated once at its full length", (): void => {
    const lengths: number[] = [];
    const values: Float32Array = readAccessor(
      {
        accessors: [{ bufferView: 0, componentType: 5121, count: 2, type: "VEC2" }],
        bufferViews: [{ buffer: 0, byteLength: 4 }],
        payloads: [new Uint8Array([1, 2, 3, 4])],
      },
      0,
      (length: number): Float32Array => {
        lengths.push(length);
        return new Float32Array(length);
      },
    );
    assert.deepEqual(values, Float32Array.of(1, 2, 3, 4));
    assert.deepEqual(lengths, [4]);
  });

  test("names the accessor whose count no array can hold", (): void => {
    assert.throws(
      (): unknown => read(new Uint8Array(0), { componentType: 5126, count: 2 ** 40, type: "VEC3" }, []),
      (error: unknown): boolean =>
        error instanceof ImportFault &&
        error.path === "accessors[0]" &&
        error.reason === "Its 1099511627776 elements of 3 numbers do not fit in memory.",
    );
  });

  test("passes on an allocation error that is not a matter of size", (): void => {
    const broken: Error = new Error("broken allocator");
    assert.throws(
      (): unknown =>
        readAccessor(
          { accessors: [{ componentType: 5126, count: 1, type: "SCALAR" }], bufferViews: [], payloads: [] },
          0,
          (): Float32Array => {
            throw broken;
          },
        ),
      (error: unknown): boolean => error === broken,
    );
  });

  test("skips the padding below short matrix columns", (): void => {
    assert.deepEqual(
      read(new Uint8Array([1, 2, 99, 99, 3, 4, 99, 99]), { bufferView: 0, componentType: 5121, count: 1, type: "MAT2" }),
      [1, 2, 3, 4],
    );
  });

  test("starts without a view at zero and replaces the elements a sparse record names", (): void => {
    const bytes: Uint8Array = new Uint8Array(16);
    bytes.set([1, 3]);
    new DataView(bytes.buffer).setFloat32(4, 5, true);
    new DataView(bytes.buffer).setFloat32(8, 7, true);
    const views: Record<string, unknown>[] = [
      { buffer: 0, byteLength: 2 },
      { buffer: 0, byteOffset: 4, byteLength: 8 },
    ];
    const accessor: Record<string, unknown> = {
      componentType: 5126,
      count: 4,
      type: "SCALAR",
      sparse: {
        count: 2,
        indices: { bufferView: 0, componentType: 5121 },
        values: { bufferView: 1 },
      },
    };
    assert.deepEqual(read(bytes, { componentType: 5126, count: 2, type: "VEC2" }), [0, 0, 0, 0]);
    assert.deepEqual(read(bytes, accessor, views), [0, 5, 0, 7]);
    assert.throws((): unknown => read(bytes, { ...accessor, count: 3 }, views), /rise below 3, but entry 1 is 3/u);
    bytes.set([1, 1]);
    assert.throws((): unknown => read(bytes, accessor, views), /rise below 4, but entry 1 is 1/u);
  });
});
