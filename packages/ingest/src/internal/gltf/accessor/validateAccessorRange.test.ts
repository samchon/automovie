import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { validateAccessorRange } from "./validateAccessorRange";

describe("validateAccessorRange", (): void => {
  const accessor = { bufferView: 0, componentType: 5123, type: "VEC3", count: 2, byteOffset: 1 };

  test("admits a dense extent ending exactly at the end of a strided view", (): void => {
    // Offset 1, one intervening stride of 8 and a final 6-byte vector.
    assert.doesNotThrow(() => validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 8 }]));
    assert.throws(() => validateAccessorRange(accessor, 3, [{ byteLength: 14, byteStride: 8 }]), {
      message: "accessors[3] requires 15 bytes inside a bufferView of 14 bytes.",
    });
  });

  test("packs elements tightly in a view without a stride", (): void => {
    // Offset 1 and two 6-byte vectors.
    assert.doesNotThrow(() => validateAccessorRange(accessor, 0, [{ byteLength: 13 }]));
    assert.throws(() => validateAccessorRange(accessor, 0, [{ byteLength: 12 }]), {
      message: "accessors[0] requires 13 bytes inside a bufferView of 12 bytes.",
    });
  });

  test("refuses a stride shorter than one padded element", (): void => {
    assert.throws(() => validateAccessorRange(accessor, 0, [{ byteLength: 15, byteStride: 5 }]), {
      message: "accessors[0] element size 6 exceeds bufferView byteStride 5.",
    });
  });

  test("leaves storage without a view to a sparse declaration", (): void => {
    const sparse = { componentType: 5126, type: "SCALAR", count: 1, sparse: {} };
    assert.doesNotThrow(() => validateAccessorRange(sparse, 0, []));
    assert.throws(() => validateAccessorRange({ componentType: 5126, type: "SCALAR", count: 1 }, 2, []), {
      message: "accessors[2] needs a bufferView or a complete sparse payload.",
    });
  });
});
