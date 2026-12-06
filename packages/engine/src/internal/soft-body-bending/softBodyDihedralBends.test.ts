import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyDihedralBends } from "./softBodyDihedralBends";

describe("softBodyDihedralBends", () => {
  it("lists each shared edge once as [edge, edge, opposite, opposite] in row-major cell order", () => {
    // One cell: its diagonal 0-3 between triangles (0, 1, 3) and (0, 3, 2).
    assert.deepEqual([...softBodyDihedralBends(2, 2)], [0, 3, 1, 2]);
    // Two cells side by side: each diagonal, and the column edge 1-4 between
    // (0, 1, 4) and (1, 5, 4).
    assert.deepEqual([...softBodyDihedralBends(3, 2)], [0, 4, 1, 3, 1, 4, 0, 5, 1, 5, 2, 4]);
    // Two cells stacked: each diagonal, and the row edge 2-3 between (0, 3, 2) and (2, 3, 5).
    assert.deepEqual([...softBodyDihedralBends(2, 3)], [0, 3, 1, 2, 2, 3, 0, 5, 2, 5, 3, 4]);
  });

  it("counts cells plus interior row and column edges, and none on a cord or strip", () => {
    // 4 x 3: 6 diagonals, 3 interior row edges, 4 interior column edges.
    assert.equal(softBodyDihedralBends(4, 3).length / 4, 13);
    for (const [columns, rows] of [[1, 3], [3, 1], [1, 1]] as const) assert.equal(softBodyDihedralBends(columns, rows).length, 0);
  });
});
