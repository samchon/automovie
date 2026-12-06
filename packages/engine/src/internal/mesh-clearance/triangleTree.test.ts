import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import type { ITriangleTree } from "./ITriangleTree";
import { triangleTree } from "./triangleTree";

/** Unit right triangles at (2i, 0), listed in a scrambled order. */
const row = (count: number): IProjectedClearanceTriangle[] =>
  Array.from({ length: count }, (_: unknown, k: number): IProjectedClearanceTriangle => {
    const i: number = (5 * k) % count;
    return {
      points: [
        [2 * i, 0, 0],
        [2 * i + 1, 0, 0],
        [2 * i, 1, 0],
      ],
      vertices: [0, 1, 2],
      ordinal: i,
      area: 1,
      bounds: [2 * i, 0, 2 * i + 1, 1],
    };
  });

describe("triangleTree", () => {
  test("returns null for no triangles and one leaf for at most eight", () => {
    assert.equal(triangleTree([]), null);
    const list: IProjectedClearanceTriangle[] = row(8);
    const tree: ITriangleTree | null = triangleTree(list);
    assert.deepEqual(tree, { type: "leaf", bounds: [0, 0, 15, 1], triangles: list });
  });

  test("splits nine triangles at the median of the widest axis", () => {
    const tree: ITriangleTree | null = triangleTree(row(9));
    assert.equal(tree?.type, "branch");
    if (tree?.type !== "branch") return;
    assert.deepEqual(tree.bounds, [0, 0, 17, 1]);
    const [left, right] = tree.children;
    assert.deepEqual([left.type, right.type], ["leaf", "leaf"]);
    if (left.type !== "leaf" || right.type !== "leaf") return;
    assert.deepEqual(
      left.triangles.map((t: IProjectedClearanceTriangle): number => t.ordinal),
      [0, 1, 2, 3],
    );
    assert.deepEqual(
      right.triangles.map((t: IProjectedClearanceTriangle): number => t.ordinal),
      [4, 5, 6, 7, 8],
    );
    assert.deepEqual([left.bounds, right.bounds], [
      [0, 0, 7, 1],
      [8, 0, 17, 1],
    ]);
  });
});
