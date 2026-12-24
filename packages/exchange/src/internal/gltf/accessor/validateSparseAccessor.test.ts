import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { validateSparseAccessor } from "./validateSparseAccessor";

describe("validateSparseAccessor", (): void => {
  /** Two 2-byte indices at offset 1 and two padded 8-byte MAT2 values at offset 2. */
  function matrix(sparse: Record<string, unknown> = {}): Record<string, unknown> {
    return {
      componentType: 5121,
      type: "MAT2",
      count: 2,
      sparse: {
        count: 2,
        indices: { bufferView: 0, componentType: 5123, byteOffset: 1 },
        values: { bufferView: 1, byteOffset: 2 },
        ...sparse,
      },
    };
  }
  const bounds: Record<string, number>[] = [{ byteLength: 5 }, { byteLength: 18 }];

  test("admits dense storage and exact sparse index and padded value extents", (): void => {
    assert.doesNotThrow((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor({ count: 2 }, 0, []));
    assert.doesNotThrow((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix(), 0, bounds));
  });

  test("checks the index and value extents separately", (): void => {
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix(), 4, [{ byteLength: 4 }, bounds[1]]), {
      message: "accessors[4].sparse.indices: It ends past its buffer view.",
    });
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix(), 4, [bounds[0], { byteLength: 17 }]), {
      message: "accessors[4].sparse.values: It ends past its buffer view.",
    });
  });

  test("refuses more overrides than elements and a zero count", (): void => {
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ count: 3 }), 0, bounds), {
      message: "accessors[0].sparse.count: It replaces 3 of 2 elements.",
    });
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ count: 0 }), 0, bounds), {
      message: "accessors[0].sparse.count: 0 is no whole number from 1 on.",
    });
  });

  test("requires unsigned index components and resolvable views", (): void => {
    assert.throws(
      (): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ indices: { bufferView: 0, componentType: 5122 } }), 0, bounds),
      { message: "accessors[0].sparse.indices.componentType: It must be unsigned byte, short or int." },
    );
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ values: { bufferView: 2 } }), 0, bounds), {
      message: "accessors[0].sparse.values.bufferView: The index 2 names none of the 2 entries.",
    });
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ values: { bufferView: 1, byteOffset: -1 } }), 0, bounds), {
      message: "accessors[0].sparse.values.byteOffset: -1 is no whole number from 0 on.",
    });
    assert.throws((): ReturnType<typeof validateSparseAccessor> => validateSparseAccessor(matrix({ indices: null }), 0, bounds), {
      message: "accessors[0].sparse.indices: It must be an object.",
    });
  });
});
