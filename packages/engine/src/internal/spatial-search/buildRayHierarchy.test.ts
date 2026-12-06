import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IRayHierarchy } from "./IRayHierarchy";
import { buildRayHierarchy } from "./buildRayHierarchy";

describe("buildRayHierarchy", () => {
  test("reaches each of 607 permuted faces through median nodes whose boxes are their faces' exact bounds", () => {
    // Face ordinal k is the unit right triangle at x = 2 (307 k mod 607), so
    // the input order is a permutation of the spatial order. More than 600
    // faces send the root partition through its sampled selection.
    const positions: number[] = [];
    for (let ordinal: number = 0; ordinal < 607; ++ordinal) {
      const x: number = 2 * ((ordinal * 307) % 607);
      positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
    }
    const indices: number[] = Array.from({ length: 3 * 607 }, (_, index: number): number => index);
    const tree: IRayHierarchy = buildRayHierarchy(positions, indices);

    assert.deepEqual(
      Array.from(tree.order).sort((a: number, b: number): number => a - b),
      Array.from({ length: 607 }, (_, ordinal: number): number => ordinal),
    );
    const reached: number[] = [];
    const visit = (node: number, from: number, to: number): void => {
      // The node's box is the exact extent of the faces at its positions.
      const xs: number[] = [];
      for (let i: number = from; i < to; ++i) {
        const x: number = positions[9 * tree.order[i]!]!;
        xs.push(x, x + 1);
      }
      assert.deepEqual(
        Array.from(tree.box.subarray(6 * node, 6 * node + 6)),
        [Math.min(...xs), 0, 0, Math.max(...xs), 1, 0],
      );
      if (tree.leftChild[node] === -1) {
        assert.equal(tree.rightChild[node], -1);
        assert.deepEqual([tree.first[node], tree.span[node]], [from, to - from]);
        assert.ok(to - from >= 1 && to - from <= 4);
        for (let i: number = from; i < to; ++i) reached.push(tree.order[i]!);
        return;
      }
      assert.equal(tree.span[node], 0);
      // The left child takes the lower half rounded down, all at or left of the right child.
      const middle: number = from + Math.floor((to - from) / 2);
      const leftMost: number = Math.max(...Array.from(tree.order.subarray(from, middle), (t: number) => positions[9 * t]!));
      const rightLeast: number = Math.min(...Array.from(tree.order.subarray(middle, to), (t: number) => positions[9 * t]!));
      assert.ok(leftMost < rightLeast);
      visit(tree.leftChild[node]!, from, middle);
      visit(tree.rightChild[node]!, middle, to);
    };
    visit(0, 0, 607);
    assert.equal(reached.length, 607);
    assert.equal(new Set(reached).size, 607);

    // Each traversal position stores its face's first corner and two edges.
    for (let i: number = 0; i < 607; ++i) {
      const x: number = positions[9 * tree.order[i]!]!;
      assert.deepEqual(Array.from(tree.edge.subarray(9 * i, 9 * i + 9)), [x, 0, 0, 1, 0, 0, 0, 1, 0]);
    }
  });

  test("keeps coincident faces in one leaf in input order and builds no node for no faces", () => {
    const positions: number[] = [];
    for (let face: number = 0; face < 6; ++face) positions.push(0, 0, 0, 3, 0, 0, 0, 3, 0);
    const indices: number[] = Array.from({ length: 18 }, (_, index: number): number => index);
    const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
    assert.deepEqual(Array.from(tree.leftChild), [-1]);
    assert.deepEqual([tree.first[0], tree.span[0]], [0, 6]);
    assert.deepEqual(Array.from(tree.order), [0, 1, 2, 3, 4, 5]);
    assert.deepEqual(Array.from(tree.box), [0, 0, 0, 3, 3, 0]);

    const empty: IRayHierarchy = buildRayHierarchy([], []);
    assert.deepEqual([empty.box.length, empty.leftChild.length, empty.order.length, empty.edge.length], [0, 0, 0, 0]);
  });

  test("bounds centroids of coordinates whose sum overflows by their largest magnitude", () => {
    const M: number = Number.MAX_VALUE;
    // Faces 0 and 1 have x centroids 5 M / 6 and 2 M / 3. Both plain sums
    // overflow to the same infinity, which would rank face 0 first by ordinal.
    const positions: number[] = [M, 0, 0, M, 1, 0, M / 2, 0, 0, M, 0, 0, M, 1, 0, 0, 0, 0];
    for (let face: number = 2; face < 6; ++face) positions.push(face, 0, 0, face, 1, 0, face, 0, 1);
    const indices: number[] = Array.from({ length: 18 }, (_, index: number): number => index);
    const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
    // The median split leaves faces 2, 3 and 4 left and 5, 1, 0 right, each leaf sorted by centroid.
    assert.deepEqual(Array.from(tree.box.subarray(0, 6)), [0, 0, 0, M, 1, 1]);
    assert.deepEqual(Array.from(tree.order), [2, 3, 4, 5, 1, 0]);
  });
});
