import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IRayHierarchy } from "./IRayHierarchy";
import { buildRayHierarchy } from "./buildRayHierarchy";

describe("buildRayHierarchy", () => {
  test("reaches each of 607 permuted faces through 12-bucket SAH nodes whose boxes are their faces' exact bounds", () => {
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
    const visit = (node: number): { readonly from: number; readonly to: number } => {
      if (tree.leftChild[node] === -1) {
        assert.equal(tree.rightChild[node], -1);
        const from: number = tree.first[node]!;
        const span: number = tree.span[node]!;
        const to: number = from + span;
        assert.ok(span >= 1 && span <= 4);
        const xs: number[] = [];
        for (let i: number = from; i < to; ++i) {
          const x: number = positions[9 * tree.order[i]!]!;
          xs.push(x, x + 1);
          reached.push(tree.order[i]!);
        }
        assert.deepEqual(
          Array.from(tree.box.subarray(6 * node, 6 * node + 6)),
          [Math.min(...xs), 0, 0, Math.max(...xs), 1, 0],
        );
        return { from, to };
      }
      assert.equal(tree.span[node], 0);
      const leftRange = visit(tree.leftChild[node]!);
      const rightRange = visit(tree.rightChild[node]!);
      assert.equal(leftRange.to, rightRange.from);
      const xs: number[] = [];
      for (let i: number = leftRange.from; i < rightRange.to; ++i) {
        const x: number = positions[9 * tree.order[i]!]!;
        xs.push(x, x + 1);
      }
      assert.deepEqual(
        Array.from(tree.box.subarray(6 * node, 6 * node + 6)),
        [Math.min(...xs), 0, 0, Math.max(...xs), 1, 0],
      );
      const leftMost: number = Math.max(
        ...Array.from(tree.order.subarray(leftRange.from, leftRange.to), (t: number) => positions[9 * t]!),
      );
      const rightLeast: number = Math.min(
        ...Array.from(tree.order.subarray(rightRange.from, rightRange.to), (t: number) => positions[9 * t]!),
      );
      assert.ok(leftMost < rightLeast);
      return { from: leftRange.from, to: rightRange.to };
    };
    const rootRange = visit(0);
    assert.deepEqual(rootRange, { from: 0, to: 607 });
    assert.equal(reached.length, 607);
    assert.equal(new Set(reached).size, 607);

    // Each traversal position stores its face's original corners.
    for (let i: number = 0; i < 607; ++i) {
      const x: number = positions[9 * tree.order[i]!]!;
      assert.deepEqual(Array.from(tree.corner.subarray(9 * i, 9 * i + 9)), [x, 0, 0, x + 1, 0, 0, x, 1, 0]);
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
    assert.deepEqual([empty.box.length, empty.leftChild.length, empty.order.length, empty.corner.length], [0, 0, 0, 0]);
  });

  test("bounds centroids of coordinates whose sum overflows by their largest magnitude", () => {
    const M: number = Number.MAX_VALUE;
    // Faces 0 and 1 have x centroids 5 M / 6 and 2 M / 3. Both plain sums
    // overflow to the same infinity, which would rank face 0 first by ordinal.
    const positions: number[] = [M, 0, 0, M, 1, 0, M / 2, 0, 0, M, 0, 0, M, 1, 0, 0, 0, 0];
    for (let face: number = 2; face < 6; ++face) positions.push(face, 0, 0, face, 1, 0, face, 0, 1);
    const indices: number[] = Array.from({ length: 18 }, (_, index: number): number => index);
    const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
    assert.deepEqual(Array.from(tree.box.subarray(0, 6)), [0, 0, 0, M, 1, 1]);
    assert.deepEqual(Array.from(tree.order), [2, 3, 4, 5, 1, 0]);
  });

  test("separates a dense small cluster from sparse large room triangles at the root via SAH", () => {
    // 40 dense 0.05 m triangles clustered near x = 0..0.4 plus 2 large 10 m room
    // walls near x = 10..20. EqualCounts median would split the dense cluster in
    // half and keep huge room bounds tangled with half the cluster; 12-bucket SAH
    // cleanly isolates the dense cluster from the large room walls on the very
    // first split.
    const positions: number[] = [];
    for (let i: number = 0; i < 40; ++i) {
      const x: number = i * 0.01;
      positions.push(x, 0, 0, x + 0.05, 0, 0, x, 0.05, 0);
    }
    positions.push(10, 0, 0, 20, 0, 0, 10, 10, 0);
    positions.push(11, 0, 0, 21, 0, 0, 11, 10, 0);
    const indices: number[] = Array.from({ length: positions.length / 3 }, (_, i: number): number => i);
    const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
    const leftChild: number = tree.leftChild[0]!;
    const rightChild: number = tree.rightChild[0]!;
    assert.ok(leftChild >= 0 && rightChild >= 0);
    // Left child holds ONLY the dense cluster (max x < 1.0); right child holds
    // ONLY the 2 large room walls (min x >= 10, leaf of span 2).
    assert.ok(tree.box[6 * leftChild + 3]! < 1.0);
    assert.ok(tree.box[6 * rightChild]! >= 10);
    assert.equal(tree.span[rightChild], 2);
  });
});
