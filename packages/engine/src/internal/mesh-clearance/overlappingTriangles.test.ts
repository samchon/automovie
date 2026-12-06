import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import { overlappingTriangles } from "./overlappingTriangles";
import { triangleTree } from "./triangleTree";

const row: IProjectedClearanceTriangle[] = Array.from({ length: 12 }, (_: unknown, i: number): IProjectedClearanceTriangle => ({
  points: [
    [2 * i, 0, 0],
    [2 * i + 1, 0, 0],
    [2 * i, 1, 0],
  ],
  vertices: [0, 1, 2],
  ordinal: i,
  area: 1,
  bounds: [2 * i, 0, 2 * i + 1, 1],
}));

const ordinals = (bounds: number[]): number[] =>
  [...overlappingTriangles(triangleTree(row), bounds)].map((t: IProjectedClearanceTriangle): number => t.ordinal);

describe("overlappingTriangles", () => {
  test("yields every triangle whose box meets the query, boundaries included", () => {
    assert.deepEqual(ordinals([3, 0, 4.5, 0.5]), [1, 2]);
    assert.deepEqual(ordinals([13, 1, 16, 2]), [6, 7, 8]);
    assert.deepEqual(ordinals([-10, -10, 100, 100]), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });

  test("yields nothing for a gap, a box outside the tree or no tree", () => {
    assert.deepEqual(ordinals([1.25, 0, 1.75, 1]), []);
    assert.deepEqual(ordinals([0, 2, 30, 3]), []);
    assert.deepEqual([...overlappingTriangles(null, [0, 0, 1, 1])], []);
  });
});
