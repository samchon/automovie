import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { readQuadraticRefinementIntervals } from "./readQuadraticRefinementIntervals";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

describe("readQuadraticRefinementIntervals", () => {
  test("groups rows by sorted normal and keeps the tightest endpoints", () => {
    // Rows 0, 1 and 3 share the normal x0 + 2 x1; row 2 is x0 alone.
    const input: IAutoMovieSolveQuadraticProgram.IInput = {
      diagonal: [1, 1],
      linear: [0, 0],
      rows: [
        { indices: [1, 0], weights: [2, 1], lower: 0, upper: 5 },
        { indices: [0, 1], weights: [1, 2], lower: 1, upper: null },
        { indices: [0], weights: [1], lower: null, upper: 3 },
        { indices: [1, 0], weights: [2, 1], lower: 0, upper: 4 },
      ],
    };
    assert.deepEqual(readQuadraticRefinementIntervals(input), [
      { indices: [0, 1], weights: [1, 2], lower: 1, upper: 4, lowerOwner: 1, upperOwner: 3, originals: [0, 1, 3] },
      { indices: [0], weights: [1], lower: null, upper: 3, lowerOwner: -1, upperOwner: 2, originals: [2] },
    ]);
    assert.deepEqual(input.rows[0]!.indices, [1, 0]);
  });

  test("separates rows whose weights differ", () => {
    const groups = readQuadraticRefinementIntervals({
      diagonal: [1],
      linear: [0],
      rows: [
        { indices: [0], weights: [1], lower: 0, upper: null },
        { indices: [0], weights: [2], lower: 0, upper: null },
      ],
    });
    assert.deepEqual(
      groups.map((group) => group.originals),
      [[0], [1]],
    );
  });

  test("refuses an empty intersection", () => {
    assert.throws(
      () =>
        readQuadraticRefinementIntervals({
          diagonal: [1],
          linear: [0],
          rows: [
            { indices: [0], weights: [1], lower: 2, upper: 3 },
            { indices: [0], weights: [1], lower: null, upper: 1 },
          ],
        }),
      /^Error: Exact QP interval intersection is empty: \{"originals":\[0,1\],"lower":2,"upper":1,/,
    );
  });
});
