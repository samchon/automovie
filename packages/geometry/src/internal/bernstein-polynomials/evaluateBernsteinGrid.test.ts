import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { evaluateBernsteinGrid } from "./evaluateBernsteinGrid";
import { interpolateBernsteinRow } from "./interpolateBernsteinRow";

describe("evaluateBernsteinGrid", () => {
  test("evaluates each cross-path column along the outer parameter", () => {
    // Rows move linearly from x = 0 to x = 2; the cross path keeps y.
    assert.deepEqual(
      evaluateBernsteinGrid(
        [
          [[0, 0, 0], [0, 1, 0]],
          [[2, 0, 0], [2, 1, 0]],
        ],
        0.5,
      ),
      [[1, 0, 0], [1, 1, 0]],
    );
  });

  test("reads four rows with the bits of the general reduction and leaves them alone", () => {
    const grid: AutoMovieVector3Tuple[][] = [
      [[0.1, -7, 1e8], [3, 1 / 7, 0]],
      [[0.7, 1 / 3, 0.3], [0.2, -5, 1e-9]],
      [[-1.9, 2e-9, 5], [11, 0.9, -4]],
      [[4.3, 11, -1e8], [-0.6, 2, 1 / 9]],
    ];
    const before: AutoMovieVector3Tuple[][] = structuredClone(grid);
    for (const t of [0.1, 1 / 3, 0.77]) {
      const expected: AutoMovieVector3Tuple[] = [0, 1].map((k: number): AutoMovieVector3Tuple => {
        const column: AutoMovieVector3Tuple[] = grid.map((row): AutoMovieVector3Tuple => [...row[k]!]);
        for (let length: number = 4; length > 1; --length) interpolateBernsteinRow(column, length, t);
        return column[0]!;
      });
      assert.deepEqual(evaluateBernsteinGrid(grid, t), expected);
    }
    assert.deepEqual(grid, before);
  });

  test("returns the last row at the outer end", () => {
    assert.deepEqual(
      evaluateBernsteinGrid([[[0, 0, 0]], [[1, 2, 3]], [[5, 6, 7]]], 1),
      [[5, 6, 7]],
    );
  });
});
