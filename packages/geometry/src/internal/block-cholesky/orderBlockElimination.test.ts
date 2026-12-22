import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { orderBlockElimination } from "./orderBlockElimination";

describe("orderBlockElimination", () => {
  it("runs along a chain and leaves the shared blocks last without wider fill", () => {
    // Shared blocks 0 and 1 of 6 variables, then a chain of 40 blocks of 48.
    const keys: number[] = Array.from({ length: 40 }, (_, i) => 2 + i);
    const steps = orderBlockElimination({
      sizes: [6, 6, ...keys.map(() => 48)],
      pairs: keys.flatMap((key): [number, number][] => [
        [key, 0],
        [1, key],
        ...(key > 2 ? [[key - 1, key] as [number, number]] : []),
      ]),
    });
    assert.deepEqual(
      steps.map((step) => step.block),
      [...keys, 0, 1],
    );
    steps.forEach((step, at) =>
      assert.deepEqual(
        step.below,
        [...(at < 39 ? [at + 1] : []), 40, 41].filter((later) => later > at),
      ),
    );
  });

  it("weighs a neighbour by its variables, not by its count", () => {
    // Block 0 touches three blocks of one variable, block 4 one block of ten.
    const steps = orderBlockElimination({
      sizes: [2, 1, 1, 1, 10, 10],
      pairs: [
        [0, 1],
        [0, 2],
        [0, 3],
        [1, 2],
        [2, 3],
        [1, 3],
        [4, 5],
        [1, 4],
        [2, 4],
        [3, 4],
      ],
    });
    assert.equal(steps[0]!.block, 0);
    assert.deepEqual(steps[0]!.below, [1, 2, 3].map((b) => steps.findIndex((s) => s.block === b)));
  });

  it("lists every later pair that eliminating a block joins", () => {
    // A ring of six: each elimination joins the two neighbours of the block.
    const ring: [number, number][] = Array.from({ length: 6 }, (_, i) => [
      i,
      (i + 1) % 6,
    ]);
    const steps = orderBlockElimination({ sizes: [1, 1, 1, 1, 1, 1], pairs: ring });
    const at = (block: number): number =>
      steps.findIndex((step) => step.block === block);
    const joined: Set<string> = new Set(
      ring.map(([a, b]) => [at(a), at(b)].sort((x, y) => x - y).join()),
    );
    steps.forEach((_, p) => {
      const below: number[] = steps
        .map((__, q) => q)
        .filter((q) => q > p && joined.has(`${p},${q}`));
      for (const a of below)
        for (const b of below) if (a < b) joined.add(`${a},${b}`);
      assert.deepEqual(steps[p]!.below, below);
    });
  });
});
