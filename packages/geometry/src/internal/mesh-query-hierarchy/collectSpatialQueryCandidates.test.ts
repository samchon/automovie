import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSpatialQueryEntry } from "@automovie/interface";
import { buildMeshQueryHierarchy } from "./buildMeshQueryHierarchy";
import { collectSpatialQueryCandidates } from "./collectSpatialQueryCandidates";

function entry(ordinal: number, low: number[], high: number[]): IAutoMovieSpatialQueryEntry {
  return { ordinal, low, high, centre: low.map((l: number, i: number) => (l + high[i]!) / 2) };
}

// Unit cubes along x at 0..19, plus one at x = 30.
const ENTRIES: IAutoMovieSpatialQueryEntry[] = [...Array.from({ length: 20 }, (_, i: number) => entry(i, [i, 0, 0], [i + 1, 1, 1])), entry(20, [30, 0, 0], [31, 1, 1])];

describe("collectSpatialQueryCandidates", () => {
  test("returns overlapping entries, touching ones included, ordered by first shared cell then ordinal", () => {
    const tree = buildMeshQueryHierarchy(ENTRIES.slice());
    const found = collectSpatialQueryCandidates(tree, entry(-1, [2.5, 0.2, 0.2], [5, 0.8, 0.8]), 1, "overlap");
    // Cubes 2, 3, 4 overlap and cube 5 touches at x = 5.
    assert.deepEqual(found.map((e) => e.ordinal), [2, 3, 4, 5]);
  });

  test("widens the population to entries sharing a grid cell with the subject", () => {
    const tree = buildMeshQueryHierarchy(ENTRIES.slice());
    // With cell 10, the subject [2.5, 5] lies in cell 0, shared by cubes 0..9 (cube 9 reaches x = 10, cell 1, from cell 0).
    const found = collectSpatialQueryCandidates(tree, entry(-1, [2.5, 0.2, 0.2], [5, 0.8, 0.8]), 10, "shared-cell");
    assert.deepEqual(found.map((e) => e.ordinal), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  test("returns the prepared entries themselves, ordered by first shared cell before ordinal", () => {
    // Ordinals deliberately disagree with position: ordinal 3 sits at x = 0.
    const entries = [entry(3, [0, 0, 0], [1, 1, 1]), entry(0, [1.5, 0, 0], [2.5, 1, 1]), entry(1, [2.2, 0, 0], [3.2, 1, 1]), entry(2, [5, 0, 0], [6, 1, 1])];
    const tree = buildMeshQueryHierarchy(entries.slice());
    // The subject spans x cells 1 and 2. Ordinals 3 (touching) and 0 overlap it
    // and both first share cell 1, so the ordinal breaks the tie; ordinal 1
    // only shares cell 2 and ordinal 2 shares no cell.
    const subject = entry(-1, [1, 0, 0], [2, 1, 1]);
    const overlap = collectSpatialQueryCandidates(tree, subject, 1, "overlap");
    assert.equal(overlap[0], entries[1]);
    assert.deepEqual(overlap.map((e) => e.ordinal), [0, 3]);
    assert.deepEqual(collectSpatialQueryCandidates(tree, subject, 1, "shared-cell").map((e) => e.ordinal), [0, 3, 1]);
    assert.deepEqual(collectSpatialQueryCandidates(tree, subject, Infinity, "shared-cell").map((e) => e.ordinal), [0, 1, 2, 3]);
  });

  test("drops the overlapping entries whose boxes stay off a given plane", () => {
    const tree = buildMeshQueryHierarchy(ENTRIES.slice());
    const subject = entry(-1, [2.5, 0, 0], [7, 1, 1]);
    // The plane x + y = 5 meets the unit cubes from x = 3 to x = 5 (cube 3 at
    // its edge (4, 1)); a slack of 0.8 also reaches cube 2, sqrt(1 / 2) away, and cube 6.
    const normal: number[] = [Math.SQRT1_2, Math.SQRT1_2, 0];
    const collect = (slack: number, turn: number): number[] =>
      collectSpatialQueryCandidates(
        tree, subject, 1, "overlap", { normal: normal.map((n) => n * turn), point: [5, 0, 0], slack },
      ).map((e) => e.ordinal);
    for (const turn of [1, -1]) {
      assert.deepEqual(collect(1e-9, turn), [3, 4, 5]);
      assert.deepEqual(collect(0.8, turn), [2, 3, 4, 5, 6]);
    }
  });

  test("refuses a nonpositive cell width", () => {
    const tree = buildMeshQueryHierarchy(ENTRIES.slice());
    for (const cell of [0, -1])
      assert.throws(() => collectSpatialQueryCandidates(tree, ENTRIES[0]!, cell, "overlap"), /positive cell width/);
  });
});
