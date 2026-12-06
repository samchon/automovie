import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
