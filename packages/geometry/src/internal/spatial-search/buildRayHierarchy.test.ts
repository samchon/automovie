import type { IAutoMovieDetailedMeshRayCaster } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { castRayHierarchy } from "../mesh-ray-query/castRayHierarchy";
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

  test("exercises twelve buckets and four-member leaves on small inputs below the partition threshold", () => {
    for (const faces of [8, 16]) {
      const positions: number[] = [];
      for (let t = 0; t < faces; ++t) {
        const x: number = 2 * t;
        positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
      }
      const indices: number[] = Array.from({ length: 3 * faces }, (_, i: number): number => i);
      const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
      const seen: number[] = [];
      const visit = (node: number): void => {
        if (tree.leftChild[node] === -1) {
          assert.ok(tree.span[node]! >= 1 && tree.span[node]! <= 4, `leaf span ${tree.span[node]}`);
          for (let i = tree.first[node]!; i < tree.first[node]! + tree.span[node]!; ++i)
            seen.push(tree.order[i]!);
          return;
        }
        assert.equal(tree.span[node], 0);
        visit(tree.leftChild[node]!);
        visit(tree.rightChild[node]!);
      };
      visit(0);
      assert.deepEqual(seen.slice().sort((a, b) => a - b), Array.from({ length: faces }, (_, i) => i));
    }
    // A clustered distribution distinguishes the 12-bucket SAH split from a median split:
    // six coincident faces at x=0 and two faces at x=10 and x=12 split 6/2, not 4/4.
    const positions: number[] = [];
    for (let t = 0; t < 8; ++t) {
      const x: number = t < 6 ? 0 : 10 + 2 * (t - 6);
      positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
    }
    const indices: number[] = Array.from({ length: 24 }, (_, i: number): number => i);
    const clustered: IRayHierarchy = buildRayHierarchy(positions, indices);
    const spans: number[] = [];
    const collect = (node: number): void => {
      if (clustered.leftChild[node] === -1) {
        spans.push(clustered.span[node]!);
        return;
      }
      collect(clustered.leftChild[node]!);
      collect(clustered.rightChild[node]!);
    };
    collect(0);
    assert.deepEqual(spans.slice().sort((a, b) => a - b), [2, 6], `clustered spans ${spans}`);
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

  test("copies the corners once and reads each coordinate at most twice", () => {
    for (const faces of [50, 100])
      for (const linear of [false, true]) {
        const values: number[] = Array.from({ length: faces }, (_, t: number): number[] =>
          [t, 0, 0, t + 0.5, 0, 0, t, 1, 0]).flat();
        const indices: number[] = Array.from({ length: 3 * faces }, (_, i: number): number => i);
        let reads: number = 0;
        const positions: number[] = new Proxy(values, {
          get(target: number[], key: string | symbol, receiver: unknown): unknown {
            if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
            return Reflect.get(target, key, receiver);
          },
        });
        const lengths: unknown[] = [];
        vi.stubGlobal("Float64Array", new Proxy(Float64Array, {
          construct(target: Float64ArrayConstructor, given: unknown[]): object {
            lengths.push(given[0]);
            return Reflect.construct(target, given);
          },
        }));
        try {
          buildRayHierarchy(positions, indices, linear);
        } finally {
          vi.unstubAllGlobals();
        }
        assert.equal(lengths.filter((length: unknown): boolean => length === 9 * faces).length, 1);
        // Bounds and centroids read a corner once, and the table copies it once.
        assert.equal(reads, (linear ? 9 : 18) * faces);
      }
  });

  test("answers rays on a high-valence fan with repeated faces as one leaf of all faces does", () => {
    // Every face holds the centre, and each is listed a second time after all others.
    const spokes: number = 64;
    const positions: number[] = [0, 0, -0];
    for (let i: number = 0; i < spokes; ++i)
      positions.push(Math.cos((2 * Math.PI * i) / spokes), Math.sin((2 * Math.PI * i) / spokes), 0);
    const fan: number[] = Array.from({ length: spokes }, (_, i: number): number[] =>
      [0, 1 + i, 1 + ((i + 1) % spokes)]).flat();
    const faces: number = 2 * spokes;
    for (const once of [fan, Array.from({ length: spokes }, (_, i: number): number[] =>
      fan.slice(3 * (spokes - 1 - i), 3 * (spokes - i))).flat()]) {
      const indices: number[] = [...once, ...once];
      const tree: IRayHierarchy = buildRayHierarchy(positions, indices);
      const leaf: IRayHierarchy = buildRayHierarchy(positions, indices, true);
      assert.deepStrictEqual(Array.from(leaf.order), Array.from({ length: faces }, (_, t: number): number => t));
      for (const { order, corner } of [tree, leaf])
        assert.deepStrictEqual(
          Array.from(corner),
          Array.from(order).flatMap((t: number): number[] =>
            indices.slice(3 * t, 3 * t + 3).flatMap((v: number): number[] => positions.slice(3 * v, 3 * v + 3))),
        );

      const divided: IAutoMovieDetailedMeshRayCaster = castRayHierarchy(tree);
      const whole: IAutoMovieDetailedMeshRayCaster = castRayHierarchy(leaf);
      const down: readonly number[] = [0, 0, -1];
      // The centre, a point inside, one on a spoke and one beyond the rim.
      for (const [x, y] of [[0, 0], [0.3, 0.2], [0.5, 0], [2, 0]] as const)
        for (const maximum of [1, 2, Infinity]) {
          const origin: readonly number[] = [x, y, 2];
          assert.deepStrictEqual(
            divided.allHits(origin, down, maximum), whole.allHits(origin, down, maximum));
          assert.deepStrictEqual(
            divided.nearestDetailed(origin, down, maximum), whole.nearestDetailed(origin, down, maximum));
          assert.equal(divided.blocked(origin, down, maximum), whole.blocked(origin, down, maximum));
        }
      assert.deepEqual(
        divided.allHits([0, 0, 2], down, 2).map(({ triangle }): number => triangle),
        Array.from({ length: faces }, (_, t: number): number => t),
      );
      assert.deepEqual(divided.nearestHit([0, 0, 2], down, 2), { distance: 2, triangle: 0 });
      assert.equal(divided.blocked([0, 0, 2], down, 1.5), false);
    }
  });
});
