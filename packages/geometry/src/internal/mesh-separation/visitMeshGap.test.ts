import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMeshQueryHierarchy } from "@automovie/interface";

import type { IMeshGapBest } from "./IMeshGapBest";
import type { IMeshGapTriangle } from "./IMeshGapTriangle";
import { visitMeshGap } from "./visitMeshGap";

/** A leaf holding the right triangle with legs of 1 m at height z, whose corner reads are counted. */
function leaf(z: number, reads: { count: number }): IAutoMovieMeshQueryHierarchy<IMeshGapTriangle> {
  const corners: Float64Array = new Float64Array([0, 0, z, 1, 0, z, 0, 1, z]);
  const triangle: IMeshGapTriangle = {
    ordinal: 0,
    get corners(): Float64Array {
      ++reads.count;
      return corners;
    },
    low: [0, 0, z],
    high: [1, 1, z],
    centre: [0.5, 0.5, z],
  };
  return { type: "leaf", low: [0, 0, z], high: [1, 1, z], triangles: [triangle] };
}

describe("visitMeshGap", () => {
  test("lowers the running distance to the nearest triangle pair across branches", () => {
    const reads = { count: 0 };
    const branch: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle> = {
      type: "branch",
      low: [0, 0, 3],
      high: [1, 1, 5],
      left: leaf(5, reads),
      right: leaf(3, reads),
    };
    const best: IMeshGapBest = { distance2: Infinity };
    visitMeshGap(leaf(0, reads), branch, best);
    // The nearer child at 3 m goes first, so the child at 5 m is pruned by its box.
    assert.equal(best.distance2, 9);
    assert.equal(reads.count, 2);
  });

  test("measures the boxes of each pair of nodes once", () => {
    const reads = { count: 0 };
    // Each side splits once, so the root pair and four child pairs are measured.
    let boxes: number = 0;
    const counted = (node: IAutoMovieMeshQueryHierarchy<IMeshGapTriangle>) => ({
      ...node,
      get high(): number[] {
        ++boxes;
        return node.high;
      },
    });
    const pair = (z: number): IAutoMovieMeshQueryHierarchy<IMeshGapTriangle> => ({
      type: "branch",
      low: [0, 0, z],
      high: [1, 1, z + 1],
      left: counted(leaf(z, reads)),
      right: counted(leaf(z + 1, reads)),
    });
    const best: IMeshGapBest = { distance2: Infinity };
    visitMeshGap(pair(0), pair(5), best);
    assert.equal(best.distance2, 16);
    // The first side splits: two children against the far branch, one node read each. The nearer
    // child then meets both far leaves, two nodes read each. The farther one is cut by its distance.
    assert.equal(boxes, 2 + 2 * 2);
  });

  test("skips a pair no nearer than the running distance and stops at contact", () => {
    const reads = { count: 0 };
    const capped: IMeshGapBest = { distance2: 4 };
    visitMeshGap(leaf(0, reads), leaf(2, reads), capped);
    const touching: IMeshGapBest = { distance2: 0 };
    visitMeshGap(leaf(0, reads), leaf(0, reads), touching);
    assert.deepEqual([capped.distance2, touching.distance2, reads.count], [4, 0, 0]);
  });
});
