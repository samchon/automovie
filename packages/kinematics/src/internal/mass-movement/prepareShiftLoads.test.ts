import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { ILevelPoint } from "./ILevelPoint";
import type { ILoadAsk } from "./ILoadAsk";
import type { ILoadNode } from "./ILoadNode";
import { prepareShiftLoads } from "./prepareShiftLoads";
import { shiftLoads } from "./shiftLoads";

describe("prepareShiftLoads", () => {
  it("keeps velocity and both intervals when an incidental pose would pull outside them", () => {
    const shift = prepareShiftLoads();
    const nodes = [0, 1].map(() => ({
      sides: [{ x: 1, z: 0, most: 1 }, { x: -1, z: 0, most: 1 }], share: 0.5,
    }));
    const wish = { x: 1, z: 0, rank: 1, weight: 100, spare: 1e-6, miss: 0 };
    const asks: readonly ILoadAsk[] = [
      { ...wish, rank: 0, gains: [1, 1] },
      { ...wish, gains: [1, 0], within: [0.1, 0.3] },
      { ...wish, gains: [0, 1], within: [-0.2, -0.15] },
      { ...wish, gains: [1, 0], miss: -0.9 },
    ];
    const first = shift(nodes, asks, 1e-8);
    assert.ok(first);
    assert.ok(first[0]!.x >= 0.1 && first[0]!.x <= 0.3);
    assert.ok(first[1]!.x >= -0.2 - 1e-8 && first[1]!.x <= -0.15 + 1e-8);
    assert.ok(Math.abs(first[0]!.x + first[1]!.x) <= wish.spare + 1e-8);
    assert.equal(shift(nodes, [...asks, { ...wish, gains: [0, 1], within: [0.1, 0.2] }], 1e-8), null);
    assert.deepEqual(shift(nodes, asks, 1e-8), first);
  });

  it("a point held by two oblique lines cannot follow a wish", () => {
    const q = Math.sqrt(0.5);
    const nodes = [{
      share: 1,
      sides: [{ x: 1, z: 0 }, { x: q, z: q }].flatMap(({ x, z }) => [
        { x, z, most: 0 }, { x: -x, z: -z, most: 0 },
      ]),
    }];
    const [point] = prepareShiftLoads()(nodes, [
      { x: 0, z: 1, miss: 1, rank: 0, gains: [1], spare: 0, weight: 1 },
    ], 1e-7)!;
    assert.deepEqual(point, { x: 0, z: 0 });
  });

  it("ignores supports with no gain until a coupled constraint needs them", () => {
    for (const count of [8, 16]) {
      let reads = 0;
      const nodes = Array.from({ length: count }, (_, index) => ({
        share: 1 / count,
        get sides() {
          if (index > 0) ++reads;
          return [{ x: 1, z: 0, most: 1 }];
        },
      }));
      const ask = { x: 1, z: 0, miss: 1, rank: 0, spare: 0, weight: 1 };
      const shift = prepareShiftLoads();
      const gains = nodes.map((_, index) => index === 0 ? 1 : 0);
      const first = shift(nodes, [{ ...ask, gains }], 1e-7)!;
      assert.equal(reads, 0);
      assert.ok(Math.abs(first[0]!.x - count / (count + 1)) <= 1e-7);
      assert.ok(first.slice(1).every(({ x, z }) => x === 0 && z === 0));
      const all = shift(nodes, [{ ...ask, gains: gains.map(() => 1 / count) }], 1e-7)!;
      assert.ok(reads > 0);
      assert.ok(all.every(({ x, z }) => Math.abs(x - 0.5) <= 1e-7 && z === 0));
      assert.deepEqual(shift(nodes, [{ ...ask, gains }], 1e-7), first);
    }
  });

  it.each([8, 16])("keeps only active columns in constrained and ranked fits of %i nodes", (count) => {
    const visits = new Uint32Array(count);
    const nodes = Array.from({ length: count }, (_, index) => ({
      share: 1 / count,
      get sides() {
        visits[index] = visits[index]! + 1;
        return [{ x: 1, z: 0, most: 0.5 }, { x: -1, z: 0, most: 0.5 }];
      },
    }));
    const shift = prepareShiftLoads();
    const ask = { x: 1, z: 0, miss: 2, rank: 1, spare: 1e-6, weight: 100 };
    const gains = new Map([[count - 1, 1]]);
    const hard: ILoadAsk = { ...ask, gains, within: [0.15, 0.25] };
    const first = shift(nodes, [hard], 1e-7);
    assert.ok(first && Math.abs(first[count - 1]!.x - 0.15) <= 1e-7);
    assert.ok(first.slice(0, -1).every(({ x, z }) => x === 0 && z === 0));
    const ranked = shift(nodes, [{ ...ask, gains }], 1e-7);
    assert.ok(ranked && Math.abs(ranked[count - 1]!.x - 0.5) <= ask.spare + 1e-7);
    assert.ok(visits.slice(0, -1).every((n) => n === 0));
    const both = shift(nodes, [hard, {
      ...ask, rank: 0, miss: 0, gains: new Map([[0, 1], [count - 1, 1]]),
    }], 1e-7);
    assert.ok(both && Math.abs(both[0]!.x + both[count - 1]!.x) <= ask.spare + 1e-7);
    assert.ok(visits[0]! > 0 && visits.slice(1, -1).every((n) => n === 0));
    assert.equal(shift(nodes, [{ ...hard, gains: new Map() }], 1e-7), null);
    assert.deepEqual(shift(nodes, [hard], 1e-7), first);
  });

  it("does not open a support to admit the old pressure when a cut excludes it", () => {
    const shift = prepareShiftLoads();
    const nodes = [{ share: 1, required: true, sides: [{ x: -1, z: 0, most: -0.1 }] }];
    const ask = { x: 1, z: 0, rank: 1, miss: 0, spare: 0, weight: 1 };
    const fit = shift(nodes, [{ ...ask, gains: [0], within: [0, 0] }], 1e-7);
    assert.ok(fit && Math.abs(fit[0]!.x - 0.1) <= 1e-7);
    assert.equal(shift(nodes, [{ ...ask, gains: [1], within: [0, 0] }], 1e-7), null);
  });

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
        // Different shape with a zero-gain node (its unique minimum is zero).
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
