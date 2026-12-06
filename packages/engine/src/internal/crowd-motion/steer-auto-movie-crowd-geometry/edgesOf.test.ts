import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { edgesOf } from "./edgesOf";

describe("edgesOf", () => {
  test("gives each edge of a square its length and outward unit normal", () => {
    const edges = edgesOf([
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 2, y: 0, z: 2 },
      { x: 0, y: 0, z: 2 },
    ]);
    assert.equal(edges.length, 4);
    // The centroid is (1, 1); every normal points away from it.
    assert.deepEqual(
      edges.map((edge) => [edge.x, edge.z, edge.dx, edge.dz, edge.length, edge.nx + 0, edge.nz + 0]),
      [
        [0, 0, 2, 0, 2, 0, -1],
        [2, 0, 0, 2, 2, 1, 0],
        [2, 2, -2, 0, 2, 0, 1],
        [0, 2, 0, -2, 2, -1, 0],
      ],
    );
  });

  test("turns normals outward for either winding and skips degenerate edges", () => {
    const edges = edgesOf([
      { x: 0, y: 0, z: 0 },
      { x: 0, y: 0, z: 2 },
      { x: 0, y: 0, z: 2 },
      { x: 2, y: 0, z: 0 },
    ]);
    assert.equal(edges.length, 3);
    // The first edge runs along +Z at x = 0, left of the centroid, so its normal is -X.
    assert.equal(edges[0]!.nx, -1);
  });
});
