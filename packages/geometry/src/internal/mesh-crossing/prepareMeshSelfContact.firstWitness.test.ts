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
    const crossing = (pair: number) => ({
      triangle: 2 * pair,
      other: 2 * pair + 1,
      coplanar: false,
    });
    const allPairs = Array.from({ length: 8 }, (_, pair) => crossing(pair));
    const pairsExcept = (omitted: number) => allPairs.filter((_, pair) => pair !== omitted);
    const check = (
      pose: readonly number[],
      expectedFirst: ReturnType<typeof crossing>,
      expectedCensus: ReturnType<typeof crossing>[],
      label: string,
    ): void => {
      const first = firstReader(pose, undefined, true);
      assert.deepEqual(first, freshFirst(pose), `${label} first reader parity`);
      assert.deepEqual(first.crossings, [expectedFirst], `${label} literal first crossing`);
      const census = censusReader(pose);
      assert.deepEqual(census, freshCensus(pose), `${label} census reader parity`);
      assert.deepEqual(census.crossings, expectedCensus, `${label} literal ordered census`);
      for (const record of census.crossings) assert.equal(record.coplanar, false);
      assert.deepEqual(mesh.positions, rest, `${label} rest welds preserved`);
    };
    check(rest, crossing(6), allPairs, "rest");
    // Lift only the first pair's upright triangle by +2 in z (not x or y), removing pair 0.
    const lifted: number[] = rest.slice();
    for (const vertex of [3, 4, 5]) lifted[3 * vertex + 2] = lifted[3 * vertex + 2]! + 2;
    check(lifted, crossing(6), pairsExcept(0), "pair zero lifted in z");
    // Lift pair 6 (triangles 12/13) in z only: the first witness moves to pair 7 and pair 6 is omitted.
    const lifted6: number[] = rest.slice();
    for (const vertex of [39, 40, 41]) lifted6[3 * vertex + 2] = lifted6[3 * vertex + 2]! + 2;
    check(lifted6, crossing(7), pairsExcept(6), "pair six lifted in z");
    // Rotate pair 1's upright triangle about its own centre in x/z: all eight pairs still cross.
    const turned: number[] = rest.slice();
    for (let k = 9; k < 12; ++k) {
      const x: number = turned[3 * k]! - 4.5;
      const z: number = turned[3 * k + 2]!;
      turned[3 * k] = 4.5 + x * Math.SQRT1_2 - z * Math.SQRT1_2;
      turned[3 * k + 2] = x * Math.SQRT1_2 + z * Math.SQRT1_2;
    }
    check(turned, crossing(6), allPairs, "pair one turned");
    check(rest, crossing(6), allPairs, "undo");
    check(lifted, crossing(6), pairsExcept(0), "redo");
  });
});
