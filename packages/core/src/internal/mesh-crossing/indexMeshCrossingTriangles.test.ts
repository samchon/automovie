import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { indexMeshCrossingTriangles } from "./indexMeshCrossingTriangles";

describe("indexMeshCrossingTriangles", (): void => {
  test("indexes both explicit indexed triangles and implicit sequential vertex triples", (): void => {
    const indexed = indexMeshCrossingTriangles({
      positions: [0, 0, 0, 2, 0, 0, 0, 2, 0, 2, 2, 0],
      normals: null,
      uvs: null,
      indices: [0, 1, 2, 1, 3, 2],
      skin: null,
    });
    assert.equal(indexed.length, 2);

    const unindexed = indexMeshCrossingTriangles({
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normals: null,
      uvs: null,
      indices: null,
      skin: null,
    });
    assert.equal(unindexed.length, 1);
  });

  test("refuses incomplete position or index triples", (): void => {
    assert.throws(
      (): unknown =>
        indexMeshCrossingTriangles({
          positions: [0, 0, 0, 1, 0],
          normals: null,
          uvs: null,
          indices: null,
          skin: null,
        }),
      /Mesh crossings/,
    );
    assert.throws(
      (): unknown =>
        indexMeshCrossingTriangles({
          positions: [0, 0, 0, 1, 0, 0, 0, 1, 0],
          normals: null,
          uvs: null,
          indices: [0, 1],
          skin: null,
        }),
      /Mesh crossings/,
    );
  });
});
