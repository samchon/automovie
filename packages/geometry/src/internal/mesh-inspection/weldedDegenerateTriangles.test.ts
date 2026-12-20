import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { weldedDegenerateTriangles } from "./weldedDegenerateTriangles";

describe("weldedDegenerateTriangles", () => {
  test("lists the ordinals of triangles whose corners repeat after exact welding", () => {
    // Vertex 3 duplicates vertex 0, so the second triangle collapses only after welding.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0];
    assert.deepEqual(
      weldedDegenerateTriangles({ positions, normals: null, uvs: null, indices: [0, 1, 2, 3, 1, 0, 1, 1, 2], skin: null }),
      [1, 2],
    );
  });

  test("lists a repeated index and a reversed sound triangle apart, and refuses a missing vertex", () => {
    // Vertex 3 duplicates vertex 1: triangles 1 (0, 0, 2) and 2 (1, 3, 2) collapse.
    const positions: number[] = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 0];
    const mesh = { positions, normals: null, uvs: null, indices: [0, 1, 2, 0, 0, 2, 1, 3, 2, 2, 1, 0], skin: null };
    assert.deepEqual(weldedDegenerateTriangles(mesh), [1, 2]);
    assert.throws(() => weldedDegenerateTriangles({ ...mesh, indices: [0, 1, 4] }), /does not carry/);
  });

  test("returns nothing for a sound nonindexed triangle", () => {
    assert.deepEqual(
      weldedDegenerateTriangles({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: null, skin: null }),
      [],
    );
  });
});
