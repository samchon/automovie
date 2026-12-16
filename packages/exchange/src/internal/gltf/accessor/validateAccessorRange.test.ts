import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { validateAccessorRange } from "./validateAccessorRange";

describe("validateAccessorRange", (): void => {
  const accessor: Record<string, unknown> = { bufferView: 0, componentType: 5123, type: "VEC3", count: 2, byteOffset: 1 };

  test("admits a dense extent ending exactly at the end of a strided view", (): void => {
    // Offset 1, one intervening stride of 8 and a final 6-byte vector.
    assert.doesNotThrow((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 8 }]));
    assert.throws((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(accessor, 3, [{ byteLength: 14, byteStride: 8 }]), {
      message: "accessors[3] requires 15 bytes inside a bufferView of 14 bytes.",
    });
  });

  test("packs elements tightly in a view without a stride", (): void => {
    // Offset 1 and two 6-byte vectors.
    assert.doesNotThrow((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(accessor, 0, [{ byteLength: 13 }]));
    assert.throws((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(accessor, 0, [{ byteLength: 12 }]), {
      message: "accessors[0] requires 13 bytes inside a bufferView of 12 bytes.",
    });
  });

  test("admits exactly the packed extent including any matrix column padding", (): void => {
    for (const [componentType, type, byteLength] of [
      [5121, "MAT2", 8],
      [5120, "MAT3", 12],
      [5121, "MAT3", 12],
      [5123, "MAT3", 24],
      [5123, "MAT2", 8],
      [5126, "MAT3", 36],
      [5121, "MAT4", 16],
      [5126, "MAT4", 64],
      [5121, "VEC3", 3],
      [5122, "VEC2", 4],
      [5125, "SCALAR", 4],
      [5126, "VEC4", 16],
    ] as const) {
      const element: Record<string, unknown> = { bufferView: 0, componentType, type, count: 1 };
      validateAccessorRange(element, 0, [{ byteLength }]);
      assert.throws(
        (): void => validateAccessorRange(element, 0, [{ byteLength: byteLength - 1 }]),
        /requires .* inside a bufferView/u,
      );
    }
  });

  test("refuses a stride shorter than one padded element", (): void => {
    assert.throws((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 5 }]), {
      message: "accessors[0] element size 6 exceeds bufferView byteStride 5.",
    });
  });

  test("leaves storage without a view to a sparse declaration", (): void => {
    const sparse: Record<string, unknown> = { componentType: 5126, type: "SCALAR", count: 1, sparse: {} };
    assert.doesNotThrow((): ReturnType<typeof validateAccessorRange> => validateAccessorRange(sparse, 0, []));
    assert.throws((): ReturnType<typeof validateAccessorRange> => validateAccessorRange({ componentType: 5126, type: "SCALAR", count: 1 }, 2, []), {
      message: "accessors[2] needs a bufferView or a complete sparse payload.",
    });
  });
});
