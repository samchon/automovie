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

test("avoids Object.keys string allocations on dense graphs while preserving sparse graph support (NM24.7)", (): void => {
  const count: number = 200;
  let ownKeyCalls: number = 0;
  const wrap = <T extends object>(target: T): T =>
    new Proxy(target, {
      ownKeys(t) {
        ownKeyCalls += 1;
        return Reflect.ownKeys(t);
      },
    });
  const inputsRaw: number[][] = Array.from(
    { length: count },
    (_: unknown, i: number): number[] =>
      wrap(i % 2 === 0 ? [i + 1] : [i - 1]),
  );
  const consumers: number[][] = Array.from(
    { length: count },
    (_: unknown, i: number): number[] => (i % 2 === 0 ? [i + 1] : [i - 1]),
  );
  const labels = labelDependencyCycles(wrap(inputsRaw), consumers);
  assert.equal(labels.size, count);
  for (let i: number = 0; i < count; ++i)
    assert.equal(labels.get(i), i - (i % 2));
  assert.equal(
    ownKeyCalls,
    0,
    `expected 0 ownKeys calls on dense graph, got ${ownKeyCalls}`,
  );

  // Sparse graph with large gap still isolates separate cycles.
  const sparseInputs: number[][] = new Array<number[]>(100_000_000);
  sparseInputs[0] = [2];
  sparseInputs[2] = [0];
  sparseInputs[99_999_999] = [99_999_999];
  const sparseConsumers: number[][] = new Array<number[]>(100_000_000);
  sparseConsumers[0] = [2];
  sparseConsumers[2] = [0];
  sparseConsumers[99_999_999] = [99_999_999];
  const sparseLabels = labelDependencyCycles(sparseInputs, sparseConsumers);
  assert.equal(sparseLabels.get(0), 0);
  assert.equal(sparseLabels.get(2), 0);
  assert.equal(sparseLabels.get(99_999_999), 99_999_999);
});
