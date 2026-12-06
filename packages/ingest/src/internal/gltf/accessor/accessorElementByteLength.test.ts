import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { accessorElementByteLength } from "./accessorElementByteLength";

describe("accessorElementByteLength", (): void => {
  test("pads each matrix column to four bytes", (): void => {
    // MAT2 bytes: 2 columns of 2 padded to 4; MAT3 bytes and shorts: 3 columns padded to 4 and 8.
    assert.equal(accessorElementByteLength(5121, "MAT2"), 8);
    assert.equal(accessorElementByteLength(5120, "MAT3"), 12);
    assert.equal(accessorElementByteLength(5121, "MAT3"), 12);
    assert.equal(accessorElementByteLength(5123, "MAT3"), 24);
  });

  test("packs columns that are already aligned and every vector tightly", (): void => {
    assert.equal(accessorElementByteLength(5123, "MAT2"), 8);
    assert.equal(accessorElementByteLength(5126, "MAT3"), 36);
    assert.equal(accessorElementByteLength(5121, "MAT4"), 16);
    assert.equal(accessorElementByteLength(5126, "MAT4"), 64);
    assert.equal(accessorElementByteLength(5121, "VEC3"), 3);
    assert.equal(accessorElementByteLength(5122, "VEC2"), 4);
    assert.equal(accessorElementByteLength(5125, "SCALAR"), 4);
    assert.equal(accessorElementByteLength(5126, "VEC4"), 16);
  });
});
