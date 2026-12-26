import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { packAccessors } from "../../test/ingest/packAccessors";
import { readAccessor } from "./readAccessor";
import { readAccessorFloat32 } from "./readAccessorFloat32";
import { readAccessorUint32 } from "./readAccessorUint32";

describe("readAccessor typed-array fast paths", (): void => {
  test("matches readAccessor bit-for-bit across packed, normalized, and integer accessors", (): void => {
    const source = packAccessors([
      { type: "VEC3", componentType: 5126, values: [1.5, -2.25, 0.125, 4, 5, 6] },
      { type: "VEC2", componentType: 5121, normalized: true, values: [0, 255, 128, 64] },
      { type: "SCALAR", componentType: 5121, values: [0, 1, 2, 255] },
      { type: "SCALAR", componentType: 5123, values: [0, 1024, 65535] },
    ]);
    assert.deepEqual(
      Array.from(readAccessorFloat32(source, 0)),
      Array.from(Float32Array.from(readAccessor(source, 0))),
    );
    assert.deepEqual(
      Array.from(readAccessorFloat32(source, 1)),
      Array.from(Float32Array.from(readAccessor(source, 1))),
    );
    assert.deepEqual(
      Array.from(readAccessorUint32(source, 2)),
      Array.from(Uint32Array.from(readAccessor(source, 2))),
    );
    assert.deepEqual(
      Array.from(readAccessorUint32(source, 3)),
      Array.from(Uint32Array.from(readAccessor(source, 3))),
    );
  });
});
