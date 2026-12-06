import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("returns nothing for a sound nonindexed triangle", () => {
    assert.deepEqual(
      weldedDegenerateTriangles({ positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], normals: null, uvs: null, indices: null, skin: null }),
      [],
    );
  });
});
