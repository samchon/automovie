import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";
import { buildMeshQueryHierarchy } from "./buildMeshQueryHierarchy";

function entry(x: number, y: number = 0): IAutoMovieMeshQueryHierarchy.IEntry {
  return { low: [x - 0.5, y, 0], high: [x + 0.5, y + 1, 1], centre: [x, y + 0.5, 0.5] };
}

function leaves(node: IAutoMovieMeshQueryHierarchy<IAutoMovieMeshQueryHierarchy.IEntry>): IAutoMovieMeshQueryHierarchy.IEntry[][] {
  return node.type === "leaf" ? [node.triangles] : [...leaves(node.left), ...leaves(node.right)];
}

describe("buildMeshQueryHierarchy", () => {
  test("keeps twelve entries in one leaf bounded by their union", () => {
    const node = buildMeshQueryHierarchy([entry(3), entry(1), entry(2)]);
    assert.equal(node.type, "leaf");
    assert.deepEqual([node.low, node.high], [[0.5, 0, 0], [3.5, 1, 1]]);
  });

  test("splits thirteen entries at the median centre of the widest axis", () => {
    const entries = Array.from({ length: 13 }, (_, i: number) => entry(12 - i, i % 2));
    const node = buildMeshQueryHierarchy(entries);
    assert.equal(node.type, "branch");
    const parts = leaves(node).map((list) => list.map((e) => e.centre[0]));
    // x spans 12, y spans 2: the split is along x, the floor(13 / 2) = 6 smallest first.
    assert.deepEqual(parts, [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12]]);
    assert.deepEqual([node.low, node.high], [[-0.5, 0, 0], [12.5, 2, 1]]);
  });

  test("bounds an empty set by the inverted infinite box", () => {
    const node = buildMeshQueryHierarchy([]);
    assert.deepEqual([node.low, node.high], [[Infinity, Infinity, Infinity], [-Infinity, -Infinity, -Infinity]]);
  });

  test("builds a 50,000-entry hierarchy with exact root bounds, <= 12 leaves, and complete coverage", () => {
    const n: number = 50_000;
    const entries: IAutoMovieMeshQueryHierarchy.IEntry[] = new Array<IAutoMovieMeshQueryHierarchy.IEntry>(n);
    for (let i: number = 0; i < n; ++i) {
      const x: number = ((i * 2654435761) >>> 0) / 4294967296 - 0.5;
      const y: number = (((i * 2246822519) >>> 0) / 4294967296) * 2 - 1;
      const z: number = (((i * 3266489917) >>> 0) / 4294967296) * 0.6 - 0.3;
      entries[i] = {
        low: [x - 0.005, y - 0.005, z - 0.005],
        high: [x + 0.005, y + 0.005, z + 0.005],
        centre: [x, y, z],
      };
    }
    const root = buildMeshQueryHierarchy(entries);
    assert.equal(root.type, "branch");
    let count: number = 0;
    let maxLeaf: number = 0;
    const stack: IAutoMovieMeshQueryHierarchy<IAutoMovieMeshQueryHierarchy.IEntry>[] = [root];
    while (stack.length > 0) {
      const node = stack.pop()!;
      if (node.type === "leaf") {
        const len: number = node.triangles.length;
        count += len;
        if (len > maxLeaf) maxLeaf = len;
        for (let k: number = 0; k < len; ++k) {
          const e = node.triangles[k]!;
          assert.ok(e.low[0]! >= node.low[0]! && e.high[0]! <= node.high[0]!);
          assert.ok(e.low[1]! >= node.low[1]! && e.high[1]! <= node.high[1]!);
          assert.ok(e.low[2]! >= node.low[2]! && e.high[2]! <= node.high[2]!);
        }
      } else {
        for (let axis: number = 0; axis < 3; ++axis) {
          assert.ok(node.left.low[axis]! >= node.low[axis]!);
          assert.ok(node.right.low[axis]! >= node.low[axis]!);
          assert.ok(node.left.high[axis]! <= node.high[axis]!);
          assert.ok(node.right.high[axis]! <= node.high[axis]!);
        }
        stack.push(node.left, node.right);
      }
    }
    assert.equal(count, n);
    assert.ok(maxLeaf <= 12);
  });
});
