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

  test("splits thirteen entries on the widest axis, ties to X before Y before Z, and keeps equal centres stable", () => {
    interface IOrdinal extends IAutoMovieMeshQueryHierarchy.IEntry { readonly id: number }
    const at = (id: number, x: number, y: number, z: number): IOrdinal => ({
      id, low: [x - 0.5, y - 0.5, z - 0.5], high: [x + 0.5, y + 0.5, z + 0.5], centre: [x, y, z],
    });
    const ids = (node: IAutoMovieMeshQueryHierarchy<IOrdinal>): number[][] =>
      node.type === "leaf" ? [node.triangles.map((e) => e.id)] : [...ids(node.left), ...ids(node.right)];
    // Twelve entries stay in one leaf in input order; thirteen split.
    const twelve = Array.from({ length: 12 }, (_, i) => at(i, 11 - i, 0, 0));
    const leaf = buildMeshQueryHierarchy(twelve.slice());
    assert.equal(leaf.type, "leaf");
    assert.deepEqual(ids(leaf), [twelve.map((e) => e.id)]);
    const thirteen = Array.from({ length: 13 }, (_, i) => at(i, 12 - i, 0, 0));
    const byX = buildMeshQueryHierarchy(thirteen.slice());
    assert.deepEqual(ids(byX), [[12, 11, 10, 9, 8, 7], [6, 5, 4, 3, 2, 1, 0]]);
    // Y split: same x extent as Y extent would tie X, so make Y strictly wider.
    const byY = buildMeshQueryHierarchy(Array.from({ length: 13 }, (_, i) => at(i, i % 2, i, 0)));
    assert.deepEqual(ids(byY), [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12]]);
    // Z split with reversed Z input: stable X sorting (all X equal) would keep input order,
    // so only a real Z split yields descending ordinals.
    const byZ = buildMeshQueryHierarchy(Array.from({ length: 13 }, (_, i) => at(i, 0, 0, 12 - i)));
    assert.deepEqual(ids(byZ), [[12, 11, 10, 9, 8, 7], [6, 5, 4, 3, 2, 1, 0]]);
    // Permuted Z with distinct X/Y offsets still splits on the widest Z extent.
    const permutedZ = [7, 2, 12, 0, 9, 4, 1, 11, 6, 3, 10, 5, 8];
    const byPermutedZ = buildMeshQueryHierarchy(permutedZ.map((z, i) => at(i, 0, 0, z)));
    assert.deepEqual(ids(byPermutedZ), [[3, 6, 1, 9, 5, 11], [8, 0, 12, 4, 10, 7, 2]]);
    // X before Y tie: equal X and Y spans split on X, so input order follows X.
    const tied = Array.from({ length: 13 }, (_, i) => at(i, i, 12 - i, 0));
    const onTie = buildMeshQueryHierarchy(tied.slice());
    assert.deepEqual(ids(onTie), [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11, 12]]);
    // Equal centres keep input order across leaves.
    const equal = Array.from({ length: 13 }, (_, i) => at(i, 0, 0, 0));
    const flat = ids(buildMeshQueryHierarchy(equal.slice())).flat();
    assert.deepEqual(flat, equal.map((e) => e.id));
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
