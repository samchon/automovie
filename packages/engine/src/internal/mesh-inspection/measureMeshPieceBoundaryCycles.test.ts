import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { measureMeshPieceBoundaryCycles } from "./measureMeshPieceBoundaryCycles";

describe("measureMeshPieceBoundaryCycles", () => {
  test("walks one-use edges along their traversal and names each vertex by its outgoing triangle", () => {
    // Triangle 0 runs 0 -> 1 -> 2 -> 0; the source tags the triangle in the tens.
    const cycles: number[][] = measureMeshPieceBoundaryCycles(
      [
        { low: 0, high: 1, uses: [0], forward: [true] },
        { low: 1, high: 2, uses: [0], forward: [true] },
        { low: 0, high: 2, uses: [0], forward: [false] },
      ],
      (triangle: number, vertex: number): number => vertex + 10 * triangle,
    );
    assert.deepEqual(cycles, [[0, 1, 2]]);
  });

  test("skips interior edges and returns one cycle per boundary loop", () => {
    // Square 0 1 2 3 split on 0-2 by triangles 0 and 1, plus a separate triangle 2 on 4 5 6.
    const cycles: number[][] = measureMeshPieceBoundaryCycles(
      [
        { low: 0, high: 1, uses: [0], forward: [true] },
        { low: 1, high: 2, uses: [0], forward: [true] },
        { low: 0, high: 2, uses: [0, 1], forward: [false, true] },
        { low: 2, high: 3, uses: [1], forward: [true] },
        { low: 0, high: 3, uses: [1], forward: [false] },
        { low: 5, high: 6, uses: [2], forward: [false] },
        { low: 4, high: 6, uses: [2], forward: [true] },
        { low: 4, high: 5, uses: [2], forward: [false] },
      ],
      (triangle: number, vertex: number): number => vertex + 10 * triangle,
    );
    assert.deepEqual(cycles, [[0, 1, 12, 13], [26, 25, 24]]);
  });
});
