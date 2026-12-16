import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAccessorSource } from "./IAccessorSource";
import { readMotionAccessor } from "./readMotionAccessor";

describe("readMotionAccessor", (): void => {
  test("reads packed motion components across stride and detaches the returned samples", (): void => {
    const bytes: Uint8Array = new Uint8Array(32);
    const view: DataView = new DataView(bytes.buffer);
    const originals: readonly (readonly [number, number, number])[] = [[1, 2, 3], [5.5, -6, 7]];
    originals.forEach((sample: (typeof originals)[number], index: number): void => {
      sample.forEach((value: number, component: number): void => view.setFloat32(index * 16 + component * 4, value, true));
      view.setFloat32(index * 16 + 12, 1234, true);
    });
    const source: IAccessorSource = {
      accessors: [{ bufferView: 0, componentType: 5126, type: "VEC3", count: 2 }],
      bufferViews: [{ buffer: 0, byteLength: 32, byteStride: 16 }],
      payloads: [bytes],
    };
    const samples: number[] = readMotionAccessor(source, 0, "VEC3", "translation");
    view.setFloat32(0, 999, true);
    assert.deepEqual(samples, [1, 2, 3, 5.5, -6, 7]);
  });

  test("refuses an incompatible component type, shape, sparse source or missing view", (): void => {
    const base: Record<string, unknown> = { bufferView: 0, componentType: 5126, type: "VEC3", count: 1 };
    for (const edit of [
      { componentType: 5123 }, { type: "VEC4" }, { sparse: {} }, { bufferView: undefined },
    ]) {
      assert.throws(
        (): ReturnType<typeof readMotionAccessor> => readMotionAccessor(
          { accessors: [{ ...base, ...edit }], bufferViews: [], payloads: [] },
          0, "VEC3", "translation",
        ),
        /translation must resolve to a non-sparse FLOAT VEC3 accessor/u,
      );
    }
  });
});
