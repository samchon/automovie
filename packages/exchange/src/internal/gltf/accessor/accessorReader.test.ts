import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAccessorSource } from "./IAccessorSource";
import { accessorReader } from "./accessorReader";

describe("accessorReader", (): void => {
  test("reads normalized little-endian shorts through the view stride from the borrowed payload", (): void => {
    const payload: Uint8Array = new Uint8Array(17).subarray(1);
    const view: DataView = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
    view.setUint16(6, 32768, true);
    view.setUint16(10, 65535, true);
    const source: IAccessorSource = {
      accessors: [{ bufferView: 0, componentType: 5123, normalized: true, type: "VEC2", count: 2, byteOffset: 2 }],
      bufferViews: [{ buffer: 0, byteOffset: 2, byteLength: 14, byteStride: 6 }],
      payloads: [payload],
    };
    const read: ReturnType<typeof accessorReader> = accessorReader(source, 0, "joint weights");
    assert.equal(read(0, 1), 32768 / 65535);
    assert.equal(read(1, 0), 1);
    // The reader borrows the bytes, so a later write shows through.
    view.setUint16(10, 1, true);
    assert.equal(read(1, 0), 1 / 65535);
  });

  test("reads tightly packed floats and raw or normalized bytes", (): void => {
    const floats: Uint8Array = new Uint8Array(8);
    new DataView(floats.buffer).setFloat32(4, -2.5, true);
    const bytes: Uint8Array = Uint8Array.of(0, 51, 255);
    const source: IAccessorSource = {
      accessors: [
        { bufferView: 0, componentType: 5126, normalized: true, type: "SCALAR", count: 2 },
        { bufferView: 1, componentType: 5121, type: "SCALAR", count: 3 },
        { bufferView: 1, componentType: 5121, normalized: true, type: "SCALAR", count: 3 },
      ],
      bufferViews: [
        { buffer: 0, byteLength: 8 },
        { buffer: 1, byteLength: 3 },
      ],
      payloads: [floats, bytes],
    };
    // A FLOAT accessor is never rescaled, even when marked normalized.
    assert.equal(accessorReader(source, 0, "times")(1, 0), -2.5);
    assert.equal(accessorReader(source, 1, "joints")(1, 0), 51);
    assert.equal(accessorReader(source, 2, "weights")(1, 0), 51 / 255);
    assert.equal(accessorReader(source, 2, "weights")(2, 0), 1);
  });

  test("refuses sparse overrides and component types the profile does not read", (): void => {
    const source: IAccessorSource = {
      accessors: [
        { bufferView: 0, componentType: 5126, type: "SCALAR", count: 1, sparse: {} },
        { bufferView: 0, componentType: 5122, type: "SCALAR", count: 1 },
      ],
      bufferViews: [{ buffer: 0, byteLength: 4 }],
      payloads: [new Uint8Array(4)],
    };
    assert.throws((): ReturnType<typeof accessorReader> => accessorReader(source, 0, "times"), {
      message: "times may not use sparse overrides at the production ingest boundary.",
    });
    assert.throws((): ReturnType<typeof accessorReader> => accessorReader(source, 1, "joints"), {
      message: "joints uses componentType 5122, which this profile does not read.",
    });
    assert.throws((): ReturnType<typeof accessorReader> => accessorReader(source, 2, "joints"), { message: "accessors[2] must be an object." });
  });

  test("resolves accessor metadata once at preparation and preserves signed -0 on FLOAT reads", (): void => {
    const raw: Uint8Array = new Uint8Array(16);
    const view: DataView = new DataView(raw.buffer);
    view.setFloat32(0, -0, true);
    view.setFloat32(4, +0, true);
    view.setFloat32(8, -1.75, true);
    view.setFloat32(12, 3.5, true);

    const counts: { accessors: number; bufferViews: number; payloads: number } = {
      accessors: 0,
      bufferViews: 0,
      payloads: 0,
    };
    const accessors: unknown[] = [{ bufferView: 0, componentType: 5126, type: "VEC2", count: 2 }];
    const bufferViews: unknown[] = [{ buffer: 0, byteLength: 16 }];
    const payloads: Uint8Array[] = [raw];
    const source: IAccessorSource = {
      get accessors(): unknown[] {
        ++counts.accessors;
        return accessors;
      },
      get bufferViews(): unknown[] {
        ++counts.bufferViews;
        return bufferViews;
      },
      get payloads(): Uint8Array[] {
        ++counts.payloads;
        return payloads;
      },
    };

    const read: ReturnType<typeof accessorReader> = accessorReader(source, 0, "positions");
    const prepared: typeof counts = { ...counts };
    assert.deepEqual(prepared, { accessors: 1, bufferViews: 1, payloads: 1 });

    // Repeated, reversed, and shuffled reads touch only the bound DataView (zero metadata re-reads).
    for (const [el, comp, expected] of [
      [0, 0, -0],
      [0, 1, +0],
      [1, 0, -1.75],
      [1, 1, 3.5],
      [1, 1, 3.5],
      [0, 0, -0],
      [0, 1, +0],
    ] as const) {
      assert.ok(Object.is(read(el, comp), expected), `(${el},${comp}) expected ${expected}`);
    }
    assert.deepEqual(counts, prepared);
  });
});
