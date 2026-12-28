import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { countArrayElements } from "../test/countArrayElements";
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

  test.each([32, 64, 200])("reads the box of each of %i triangles once and keeps the order of level ones", (count) => {
    let reads: number = 0;
    const listOf = (box: (i: number) => number[]): IProjectedClearanceTriangle[] =>
      Array.from({ length: count }, (_: unknown, k: number): IProjectedClearanceTriangle => {
        const i: number = (13 * k) % count;
        const own: number[] = box(i);
        return {
          points: [],
          vertices: [0, 1, 2],
          ordinal: k,
          area: 1,
          get bounds(): number[] {
            ++reads;
            return own;
          },
        };
      });
    /** The same tree by one stable sort of a new list at every node. */
    const plain = (list: IProjectedClearanceTriangle[]): ITriangleTree => {
      const bounds: number[] = [0, 1, 2, 3].map((side: number): number =>
        (side < 2 ? Math.min : Math.max)(...list.map((t): number => t.bounds[side]!)));
      if (list.length <= 8) return { type: "leaf", bounds, triangles: list };
      const axis: number = bounds[2]! - bounds[0]! >= bounds[3]! - bounds[1]! ? 0 : 1;
      const key = (t: IProjectedClearanceTriangle): number => t.bounds[axis]! / 4 + t.bounds[axis + 2]! / 4;
      const ordered: IProjectedClearanceTriangle[] = [...list].sort((a, b): number => key(a) - key(b));
      const middle: number = Math.floor(list.length / 2);
      return { type: "branch", bounds, children: [plain(ordered.slice(0, middle)), plain(ordered.slice(middle))] };
    };
    const shapes: readonly ((i: number) => number[])[] = [
      // A field with four triangles at each place, twice as wide as deep, so both axes take turns.
      (i) => [2 * ((i >> 2) % 8), (i >> 2) >> 3, 2 * ((i >> 2) % 8) + 1, ((i >> 2) >> 3) + 1],
      // All centres in one place, with boxes of three sizes.
      (i) => [-1 - (i % 3), -1 - (i % 3), 1 + (i % 3), 1 + (i % 3)],
      // Columns that are level on the first axis, shuffled along the second.
      (i) => [i % 4, 7 * ((i * i) % 11), (i % 4) + 1, 7 * ((i * i) % 11) + 2],
    ];
    for (const shape of shapes) {
      const list: IProjectedClearanceTriangle[] = listOf(shape);
      reads = 0;
      const tree: ITriangleTree | null = triangleTree(list);
      assert.equal(reads, count);
      const expected: ITriangleTree = plain(list);
      assert.ok(reads > 4 * count, `${reads} reads by sorting at every node`);
      const told = (node: ITriangleTree): unknown =>
        node.type === "leaf"
          ? [node.bounds, node.triangles.map((t): number => t.ordinal)]
          : [node.bounds, ...node.children.map(told)];
      assert.deepEqual(told(tree!), told(expected));
    }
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

  test("skips box copies for a root leaf and skips secondary orders for shallow 9-face splits", () => {
    const leafAllocs: number = countArrayElements(() => {
      const tree = triangleTree(row(8));
      assert.equal(tree?.type, "leaf");
    });
    assert.equal(leafAllocs, 0);

    // 9 faces: only boxes (36) + keyTop (9) + first (9) = 54 typed elements,
    // no secondary axis keys/orders/upper/scratch (old code allocated 4*9 + 2*9 + 3*9 + 2*9 = 99).
    const shallowAllocs: number = countArrayElements(() => {
      const tree = triangleTree(row(9));
      assert.equal(tree?.type, "branch");
    });
    assert.ok(shallowAllocs <= 54, `shallowAllocs=${shallowAllocs}`);
  });
});
