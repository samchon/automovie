import type { IAutoMovieMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareMeshSelfContact } from "./prepareMeshSelfContact";

/** Eight independent strict crossing pairs, each four metres apart in x. */
function pairs(count: number = 8): IAutoMovieMesh {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < count; ++i) {
    const x: number = 4 * i;
    const base: number = positions.length / 3;
    positions.push(x, 0, 0, x + 1, 0, 0, x, 1, 0);
    positions.push(x + 0.25, 0.25, -1, x + 0.25, 0.25, 1, x + 0.75, 0.25, 1);
    indices.push(base, base + 1, base + 2, base + 3, base + 4, base + 5);
  }
  return { positions, indices, normals: null, uvs: null, skin: null };
}

describe("prepareMeshSelfContact first witness through local edits and refits", (): void => {
  test("keeps literal pair ordinals, the first crossing and the census through edits, refits and undo", (): void => {
    const mesh: IAutoMovieMesh = pairs();
    const rest: number[] = Array.from(mesh.positions);
    const knownPairs: ReadonlySet<string> = new Set(
      Array.from({ length: 8 }, (_, i) => `${2 * i}:${2 * i + 1}`),
    );
    const keyOf = (crossing: { readonly triangle: number; readonly other: number }): string => {
      const low: number = Math.min(crossing.triangle, crossing.other);
      const high: number = Math.max(crossing.triangle, crossing.other);
      return `${low}:${high}`;
    };
    // First-hit and census readers are separate instances; the first-hit reader is called
    // directly on each new pose without any prior census on that pose.
    const firstReader = prepareMeshSelfContact(mesh);
    const censusReader = prepareMeshSelfContact(mesh);
    const freshFirst = (pose: readonly number[]) =>
      prepareMeshSelfContact({ ...mesh, positions: Array.from(pose) })(pose, undefined, true);
    const freshCensus = (pose: readonly number[]) =>
      prepareMeshSelfContact({ ...mesh, positions: Array.from(pose) })(pose);
    const check = (pose: readonly number[], activePairs: number, label: string): void => {
      const first = firstReader(pose, undefined, true);
      assert.deepEqual(first, freshFirst(pose), `${label} first`);
      assert.equal(first.crossings.length, 1, `${label} first count`);
      const firstCrossing = first.crossings[0]!;
      assert.ok(knownPairs.has(keyOf(firstCrossing)), `${label} unknown first pair ${keyOf(firstCrossing)}`);
      const census = censusReader(pose);
      assert.deepEqual(census, freshCensus(pose), `${label} census`);
      assert.equal(census.crossings.length, activePairs, `${label} active crossing count`);
      const seen: Set<string> = new Set();
      for (const crossing of census.crossings) {
        const key: string = keyOf(crossing);
        assert.ok(knownPairs.has(key), `${label} unknown pair ${key}`);
        seen.add(key);
      }
      assert.equal(seen.size, activePairs, `${label} distinct pairs`);
      assert.ok(seen.has(keyOf(firstCrossing)), `${label} first belongs to census`);
      assert.deepEqual(mesh.positions, rest, `${label} rest welds preserved`);
    };
    check(rest, 8, "rest");
    // Lift only the first pair's upright triangle by +2 in z (not x or y), removing its crossing.
    const lifted: number[] = rest.slice();
    for (const vertex of [3, 4, 5]) lifted[3 * vertex + 2] = lifted[3 * vertex + 2]! + 2;
    check(lifted, 7, "one pair lifted in z");
    // Rotate the second pair's upright triangle about its own centre in x/z.
    const turned: number[] = rest.slice();
    for (let k = 9; k < 12; ++k) {
      const x: number = turned[3 * k]! - 4.5;
      const z: number = turned[3 * k + 2]!;
      turned[3 * k] = 4.5 + x * Math.SQRT1_2 - z * Math.SQRT1_2;
      turned[3 * k + 2] = x * Math.SQRT1_2 + z * Math.SQRT1_2;
    }
    const turnedFirst = firstReader(turned, undefined, true);
    const turnedCensus = censusReader(turned);
    assert.deepEqual(turnedFirst, freshFirst(turned), "one pair turned first");
    assert.deepEqual(turnedCensus, freshCensus(turned), "one pair turned census");
    assert.ok(turnedCensus.crossings.length >= 7 && turnedCensus.crossings.length <= 8);
    assert.ok(turnedCensus.crossings.some((c) => keyOf(c) === keyOf(turnedFirst.crossings[0]!)));
    check(rest, 8, "undo");
    check(lifted, 7, "redo");
  });
});
