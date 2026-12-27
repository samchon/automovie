import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IGltfBuffer } from "./IGltfBuffer";
import type { IGltfStream } from "./IGltfStream";
import { planGltfAttribute } from "./planGltfAttribute";
import { writeGltfStreams } from "./writeGltfStreams";

describe("glTF scalar stream packing", (): void => {
  test("packs each UV once for both tangent preparation and delivery", (): void => {
    const buffer: IGltfBuffer = { length: 0, limit: 16, views: [], streams: [], accessors: [] };
    let reads: number = 0;
    const input: ArrayLike<number> = {
      length: 2,
      get 0(): number { ++reads; return 1 + 2 ** -24; },
      get 1(): number { ++reads; return -0; },
    };
    assert.equal(planGltfAttribute(buffer, "TEXCOORD_0", input, 1, "uv"), 0);
    const packed: ArrayLike<number> = buffer.streams[0]!.values;
    assert.deepEqual(packed, Float32Array.of(1, -0));
    assert.equal(planGltfAttribute(buffer, "TEXCOORD_0", packed, 1, "uv"), 1);
    assert.equal(buffer.streams[1]!.values, packed);
    const bytes: Uint8Array = new Uint8Array(buffer.length);
    writeGltfStreams(bytes, buffer.streams);
    assert.deepEqual([...bytes], [0, 0, 128, 63, 0, 0, 0, 128, 0, 0, 128, 63, 0, 0, 0, 128]);
    assert.equal(reads, 2);
  });

  test.each([4, 1])("writes little-endian components inside a BIN slice at byte %i", (start: number): void => {
    // The first 0.5 ulp tie narrows to 1. The next rounds up to the even
    // significand ending in binary 10. Only the destination slice is writable.
    const floats: Float32Array = Float32Array.of(99, -0, 2 ** -149, -(2 ** -149), 99);
    const streams: IGltfStream[] = [
      { offset: 0, component: 5126, values: floats.subarray(1, 4) },
      { offset: 12, component: 5123, values: Uint16Array.of(0x1234) },
      { offset: 16, component: 5125, values: Uint32Array.of(0xfedcba98) },
      { offset: 20, component: 5126, values: [1 + 2 ** -24, 1 + 3 * 2 ** -24] },
      { offset: 28, component: 5123, values: [0xfffe, 0x0123] },
      { offset: 32, component: 5125, values: [0x80808080] },
      { offset: 36, component: 5121, values: [0x98] },
    ];
    const bytes: Uint8Array = new Uint8Array(start + 37 + 8).fill(0xaa);
    const bin: Uint8Array = bytes.subarray(start, start + 37).fill(0);
    writeGltfStreams(bin, streams);
    assert.deepEqual([...bin], [
      0, 0, 0, 128, 1, 0, 0, 0, 1, 0, 0, 128,
      0x34, 0x12, 0, 0, 0x98, 0xba, 0xdc, 0xfe,
      0, 0, 128, 63, 2, 0, 128, 63,
      0xfe, 0xff, 0x23, 1, 128, 128, 128, 128, 0x98,
    ]);
    assert.throws((): void => writeGltfStreams(bin, [
      { offset: 36, component: 5126, values: [1] },
    ]), RangeError);
    assert.ok(bytes.subarray(0, start).every((value: number): boolean => value === 0xaa));
    assert.ok(bytes.subarray(start + 37).every((value: number): boolean => value === 0xaa));
  });

  test("refuses a component past the largest float before a FLOAT stream is admitted", (): void => {
    const buffer: IGltfBuffer = { length: 0, limit: 128, views: [], streams: [], accessors: [] };
    for (const value of [Number.MAX_VALUE, -Number.MAX_VALUE]) {
      // Narrowing it to binary32 has overflowed already.
      const input: Float32Array = Float32Array.of(0, value, 0);
      const result: ReturnType<typeof planGltfAttribute> =
        planGltfAttribute(buffer, "POSITION", input, 1, "point");
      assert.ok(typeof result !== "number" && result.kind === "binding" && result.value === 1);
      assert.equal(buffer.length, 0);
      assert.equal(buffer.streams.length, 0);
    }
  });
});
