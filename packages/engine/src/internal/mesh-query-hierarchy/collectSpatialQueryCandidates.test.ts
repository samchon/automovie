import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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

  test("refuses a nonpositive cell width", () => {
    const tree = buildMeshQueryHierarchy(ENTRIES.slice());
    assert.throws(() => collectSpatialQueryCandidates(tree, ENTRIES[0]!, 0, "overlap"), /positive cell width/);
  });
});
