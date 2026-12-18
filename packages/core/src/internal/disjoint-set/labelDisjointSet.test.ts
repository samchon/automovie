import assert from "node:assert/strict";
import { test } from "vitest";

import { labelDisjointSet } from "./labelDisjointSet";

/** Whether the links lead from one slot to the other. */
function reaches(
  links: readonly (readonly [number, number])[],
  from: number,
  to: number,
): boolean {
  const seen: Set<number> = new Set([from]);
  for (const at of seen)
    for (const [a, b] of links) {
      if (a === at) seen.add(b);
      if (b === at) seen.add(a);
    }
  return seen.has(to);
}

/*
 * MuJoCo `engine_island_test.cc`: `DsuMergeActivatesEndpointsAndUsesMinimumRoot`
 * and `DsuRandomizedDifferentialAgainstGraphTraversal`.
 */
test("a slot takes the least slot it reaches, in whatever order the links come", (): void => {
  const size: number = 5;
  const every: (readonly [number, number])[] = [];
  for (let a: number = 0; a < size; ++a)
    for (let b: number = a + 1; b < size; ++b) every.push([b, a]);
  for (let bits: number = 0; bits < 1 << every.length; ++bits) {
    const links: (readonly [number, number])[] = every.filter(
      (_: readonly [number, number], at: number): boolean => (bits & (1 << at)) !== 0,
    );
    const labels: readonly number[] = labelDisjointSet(size, links);
    for (let slot: number = 0; slot < size; ++slot)
      assert.equal(
        labels[slot],
        [0, 1, 2, 3, 4].find((least: number): boolean => reaches(links, slot, least)),
      );
    assert.deepEqual(labelDisjointSet(size, [...links].reverse()), labels);
  }
});

/* MuJoCo `DsuMergeRedundantAndReversedEdgesAreIdempotent`. */
test("a repeated or reversed link changes nothing", (): void => {
  assert.deepEqual(
    labelDisjointSet(4, [[3, 1], [1, 3], [3, 1], [2, 2]]),
    [0, 1, 2, 1],
  );
  assert.deepEqual(labelDisjointSet(0, []), []);
});

/* MuJoCo `DsuHandlesLongConnectedBoundaryCase`. */
test("a long chain is one group", (): void => {
  const size: number = 20000;
  const labels: readonly number[] = labelDisjointSet(
    size,
    Array.from(
      { length: size - 1 },
      (_: unknown, at: number): [number, number] => [size - 1 - at, size - 2 - at],
    ),
  );
  assert.ok(labels.every((label: number): boolean => label === 0));
});
