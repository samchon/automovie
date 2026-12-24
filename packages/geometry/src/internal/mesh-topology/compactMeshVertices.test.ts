import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { compactMeshVertices } from "./compactMeshVertices";

describe("compactMeshVertices", (): void => {
  test("keeps the used vertices in their old order, whatever order the triangles name them in", (): void => {
    assert.deepEqual(compactMeshVertices(8, [7, 5, 3, 3, 5, 1]), {
      vertices: Int32Array.of(1, 3, 5, 7),
      rows: Int32Array.of(-1, 0, -1, 1, -1, 2, -1, 3),
    });
  });

  test("a mesh that uses every vertex keeps its numbers, and one without triangles keeps none", (): void => {
    assert.deepEqual(compactMeshVertices(3, [2, 1, 0]), {
      vertices: Int32Array.of(0, 1, 2),
      rows: Int32Array.of(0, 1, 2),
    });
    assert.deepEqual(compactMeshVertices(2, []), {
      vertices: new Int32Array(0),
      rows: Int32Array.of(-1, -1),
    });
  });

  test("names a vertex that a triangle uses and the mesh has not", (): void => {
    for (const missing of [-1, 3, 0.5])
      assert.throws(
        () => compactMeshVertices(3, [0, 1, missing]),
        new RegExp(`missing vertex ${missing}`, "u"),
      );
  });
});
