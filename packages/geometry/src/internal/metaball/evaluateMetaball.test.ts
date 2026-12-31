import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { buildMeshQueryHierarchy } from "../mesh-query-hierarchy/buildMeshQueryHierarchy";
import type { IMetaballSupport } from "./IMetaballSupport";
import { evaluateMetaball } from "./evaluateMetaball";

function disjointSupports(count: number): IMetaballSupport[] {
  return Array.from({ length: count }, (_, i: number): IMetaballSupport => {
    const cx: number = 4 * i;
    return {
      id: `b${String(i).padStart(3, "0")}`,
      centre: [cx, 0, 0],
      low: [cx - 1, -1, -1],
      high: [cx + 1, 1, 1],
      radius: 1,
      strength: 8,
      derivative: -48,
    };
  });
}

describe("evaluateMetaball BVH pruning", (): void => {
  test("prunes disjoint support nodes logarithmically across N, 2N and 4N balls", (): void => {
    for (const n of [16, 32, 64] as const) {
      const supports = disjointSupports(n);
      const root = buildMeshQueryHierarchy(supports);
      let nodeVisits: number = 0;
      let supportTests: number = 0;
      const observe = {
        onNodeVisit(): void {
          ++nodeVisits;
        },
        onSupportTest(): void {
          ++supportTests;
        },
      };

      // Outside all supports rejects at the root in 1 node visit and 0 support tests.
      assert.equal(evaluateMetaball(root, [-10, 0, 0], undefined, observe), 0);
      assert.equal(nodeVisits, 1);
      assert.equal(supportTests, 0);

      // Querying one interior ball visits O(log n) nodes and <= 8 leaf supports vs n linear scan.
      nodeVisits = 0;
      supportTests = 0;
      const targetX: number = 4 * Math.floor(n / 2) + 0.5;
      const densityOnly: number = evaluateMetaball(root, [targetX, 0, 0], undefined, observe);
      const log2N: number = Math.ceil(Math.log2(n));
      assert.ok(nodeVisits <= 2 * log2N + 3, `n=${n}: nodeVisits=${nodeVisits}`);
      assert.ok(supportTests <= 8, `n=${n}: supportTests=${supportTests} (linear=${n})`);
      assert.ok(supportTests < n);

      // Density-only and gradient evaluation agree bit-for-bit on scalar density.
      const grad: [number, number, number] = [0, 0, 0];
      const withGrad: number = evaluateMetaball(root, [targetX, 0, 0], grad);
      assert.equal(densityOnly, withGrad);
      assert.ok(grad[0] < 0 && grad[1] === 0 && grad[2] === 0);
    }
  });
});
