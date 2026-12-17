import assert from "node:assert/strict";
import { test } from "vitest";

import { labelDependencyCycles } from "./labelDependencyCycles";

/** Whether one slot requires another, directly or through others. */
function requires(
  inputs: readonly (readonly number[])[],
  from: number,
  to: number,
): boolean {
  const seen: Set<number> = new Set([from]);
  for (const at of seen) for (const next of inputs[at]!) seen.add(next);
  return seen.has(to);
}

test("two slots share a label exactly when each requires the other", (): void => {
  const size: number = 4;
  for (let bits: number = 0; bits < 1 << (size * size); ++bits) {
    const inputs: number[][] = Array.from(
      { length: size },
      (_: unknown, slot: number): number[] =>
        [0, 1, 2, 3].filter((to: number): boolean =>
          (bits & (1 << (slot * size + to))) !== 0),
    );
    const consumers: number[][] = inputs.map((_: number[], slot: number): number[] =>
      [0, 1, 2, 3].filter((from: number): boolean => inputs[from]!.includes(slot)));
    const labels: ReadonlyMap<number, number> = labelDependencyCycles(inputs, consumers);
    for (let slot: number = 0; slot < size; ++slot)
      assert.equal(
        labels.get(slot),
        [0, 1, 2, 3].find((least: number): boolean =>
          requires(inputs, slot, least) && requires(inputs, least, slot)),
      );
  }
});
