import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadAsk } from "./ILoadAsk";
import type { ILoadNode } from "./ILoadNode";
import { prepareShiftLoads } from "./prepareShiftLoads";
import { shiftLoads } from "./shiftLoads";

describe("prepareShiftLoads", () => {
  it("matches fresh shiftLoads bit-for-bit across repeated patterns, side flips, and edit/restore", () => {
    const box = (room: number): ILoadNode["sides"] => [
      { x: 1, z: 0, most: room },
      { x: -1, z: 0, most: room },
      { x: 0, z: 1, most: room },
      { x: 0, z: -1, most: room },
    ];
    const lineX = (room: number): ILoadNode["sides"] => [
      { x: 1, z: 0, most: room },
      { x: -1, z: 0, most: room },
      { x: 0, z: 1, most: 0 },
      { x: 0, z: -1, most: 0 },
    ];

    const cases: readonly {
      readonly nodes: readonly ILoadNode[];
      readonly asks: readonly ILoadAsk[];
      readonly close: number;
    }[] = [
      {
        nodes: [
          { sides: box(0.05), share: 0.4 },
          { sides: box(0.05), share: 0.6 },
        ],
        asks: [
          { x: 1, z: 0, miss: 0.12, rank: 0, gains: [0.6, 0.4], spare: 1e-4, weight: 100 },
          { x: 0, z: 1, miss: 0.08, rank: 1, gains: [0.3, 0.7], spare: 1e-4, weight: 10 },
        ],
        close: 1e-7,
      },
      {
        // Same CSC pattern with shifted bounds and line-shut equality flip.
        nodes: [
          { sides: lineX(0.04), share: 0.4 },
          { sides: box(0.03), share: 0.6 },
        ],
        asks: [
          { x: 1, z: 0, miss: -0.09, rank: 0, gains: [0.6, 0.4], spare: 1e-4, weight: 100 },
          { x: 0, z: 1, miss: 0.06, rank: 1, gains: [0.3, 0.7], spare: 1e-4, weight: 10 },
        ],
        close: 1e-7,
      },
      {
        // Different shape with a zero-gain node (full variables and support rows preserved).
        nodes: [
          { sides: box(0.04), share: 0.25 },
          { sides: box(0.02), share: 0.5 },
          { sides: box(0.03), share: 0.25 },
        ],
        asks: [
          { x: 1, z: 0, miss: 0.1, rank: 0, gains: [0.8, 0, 0.2], spare: 1e-4, weight: 50 },
        ],
        close: 1e-7,
      },
      // Restore first case after alternating through other shapes/bounds.
      {
        nodes: [
          { sides: box(0.05), share: 0.4 },
          { sides: box(0.05), share: 0.6 },
        ],
        asks: [
          { x: 1, z: 0, miss: 0.12, rank: 0, gains: [0.6, 0.4], spare: 1e-4, weight: 100 },
          { x: 0, z: 1, miss: 0.08, rank: 1, gains: [0.3, 0.7], spare: 1e-4, weight: 10 },
        ],
        close: 1e-7,
      },
    ];

    const shift = prepareShiftLoads();
    const results: (readonly ILevelPoint[] | null)[] = [];
    for (const one of cases) {
      const reused: readonly ILevelPoint[] | null = shift(one.nodes, one.asks, one.close);
      const fresh: readonly ILevelPoint[] | null = shiftLoads(one.nodes, one.asks, one.close);
      assert.ok(reused !== null && fresh !== null);
      assert.equal(reused.length, fresh.length);
      for (let i = 0; i < fresh.length; ++i) {
        assert.ok(Object.is(reused[i]!.x, fresh[i]!.x));
        assert.ok(Object.is(reused[i]!.z, fresh[i]!.z));
      }
      results.push(reused);
    }
    assert.deepEqual(results[3], results[0]);
  });
});
