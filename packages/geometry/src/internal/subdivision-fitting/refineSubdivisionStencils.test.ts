import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSubdivisionLevel } from "@automovie/interface";

import { admitSubdivisionCage } from "../subdivision-refinement/admitSubdivisionCage";
import { identitySubdivisionStencils } from "./identitySubdivisionStencils";
import { readSubdivisionStencil } from "./readSubdivisionStencil";
import { refineSubdivisionStencils } from "./refineSubdivisionStencils";
import type { ISubdivisionStencilRows } from "./ISubdivisionStencilRows";

/** A 3 x 3 vertex grid of four unit quads; vertex 4 is the interior one. */
const grid: IAutoMovieSubdivisionLevel = admitSubdivisionCage({
  positions: Array.from({ length: 9 }, (_, i: number): number[] => [i % 3, Math.floor(i / 3), 0]).flat(),
  faces: [
    [0, 1, 4, 3],
    [1, 2, 5, 4],
    [3, 4, 7, 6],
    [4, 5, 8, 7],
  ],
});

const refined = (level: IAutoMovieSubdivisionLevel, source: ISubdivisionStencilRows): Map<number, number>[] => {
  const table: ISubdivisionStencilRows = refineSubdivisionStencils(level.topology, source);
  return Array.from({ length: table.rowCount }, (_, i: number): Map<number, number> => readSubdivisionStencil(table, i));
};

const edgeIndex = (level: IAutoMovieSubdivisionLevel, a: number, b: number): number => {
  const vertices: readonly number[] = level.topology.edgeVertices;
  for (let e: number = 0; 2 * e < vertices.length; ++e)
    if (Math.min(vertices[2 * e]!, vertices[2 * e + 1]!) === Math.min(a, b) && Math.max(vertices[2 * e]!, vertices[2 * e + 1]!) === Math.max(a, b))
      return e;
  throw new Error(`no edge ${a}-${b}`);
};

describe("refineSubdivisionStencils", () => {
  test("gives a boundary square the crease corner, edge midpoint and face centroid rows", () => {
    const square: IAutoMovieSubdivisionLevel = admitSubdivisionCage({
      positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
      faces: [[0, 1, 2, 3]],
    });
    const rows: Map<number, number>[] = refined(square, identitySubdivisionStencils(4));
    // 4 vertex rows, 4 edge rows, 1 face row.
    assert.equal(rows.length, 9);
    // A boundary corner takes the crease mask 3/4, 1/8, 1/8 along its two boundary edges.
    assert.deepEqual(rows[0], new Map([[0, 0.75], [1, 0.125], [3, 0.125]]));
    // A boundary edge is a crease: the plain midpoint of its ends.
    const edge: number = edgeIndex(square, 0, 1);
    assert.deepEqual(rows[4 + edge], new Map([[0, 0.5], [1, 0.5]]));
    // The face point is the centroid.
    assert.deepEqual(rows[8], new Map([[0, 0.25], [1, 0.25], [2, 0.25], [3, 0.25]]));
  });

  test("gives a smooth valence-four vertex and a smooth interior edge their Catmull-Clark rows", () => {
    const rows: Map<number, number>[] = refined(grid, identitySubdivisionStencils(9));
    // v' = (n - 2)/n v + sum(e)/n^2 + sum(f)/n^2 with n = 4: itself 1/2 + 4 faces * 1/16 * 1/4,
    // each edge neighbour 1/16 + 2 faces * 1/64, each diagonal 1 face * 1/64.
    assert.deepEqual(
      rows[4],
      new Map([
        [4, 9 / 16],
        [1, 3 / 32],
        [3, 3 / 32],
        [5, 3 / 32],
        [7, 3 / 32],
        [0, 1 / 64],
        [2, 1 / 64],
        [6, 1 / 64],
        [8, 1 / 64],
      ]),
    );
    // A smooth edge is the mean of its two ends and its two face points.
    const edge: number = edgeIndex(grid, 1, 4);
    assert.deepEqual(
      rows[9 + edge],
      new Map([
        [1, 3 / 8],
        [4, 3 / 8],
        [0, 1 / 16],
        [2, 1 / 16],
        [3, 1 / 16],
        [5, 1 / 16],
      ]),
    );
  });

  test("keeps every refined row an affine combination and composes through the source rows", () => {
    const rows: Map<number, number>[] = refined(grid, identitySubdivisionStencils(9));
    for (const row of rows) assert.equal([...row.values()].reduce((sum: number, w: number): number => sum + w, 0), 1);
    // Collapse every coarse vertex onto source column 7: every refined row becomes {7: 1}.
    const collapsed: Map<number, number>[] = refined(grid, {
      ...identitySubdivisionStencils(9),
      indices: new Int32Array(9).fill(7),
    });
    for (const row of collapsed) assert.deepEqual(row, new Map([[7, 1]]));
  });
});
