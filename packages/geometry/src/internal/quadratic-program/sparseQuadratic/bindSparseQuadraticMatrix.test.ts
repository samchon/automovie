import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";
import { bindSparseQuadraticMatrix } from "./bindSparseQuadraticMatrix";

describe("bindSparseQuadraticMatrix", () => {
  test("copies the pattern and drops the values", () => {
    const matrix: AutoMovieGeometrySparseQuadratic.IMatrix = {
      rows: 2,
      columns: 2,
      start: [0, 1, 3],
      index: [0, 0, 1],
      value: [1, 2, 3],
    };
    const bound = bindSparseQuadraticMatrix(matrix, true);
    assert.deepEqual(bound, { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [] });
    assert.notEqual(bound.start, matrix.start);
    assert.notEqual(bound.index, matrix.index);
  });

  test("refuses inconsistent dimensions", () => {
    const message: RegExp = /^Error: Invalid quadratic CSC dimensions\.$/;
    assert.throws(() => bindSparseQuadraticMatrix({ rows: 1, columns: 1, start: [0], index: [], value: [] }, false), message);
    assert.throws(() => bindSparseQuadraticMatrix({ rows: 1.5, columns: 0, start: [0], index: [], value: [] }, false), message);
    assert.throws(() => bindSparseQuadraticMatrix({ rows: 1, columns: 1, start: [0, 1], index: [], value: [] }, false), message);
  });

  test("refuses a column end past the row indices", () => {
    // start[2] = 0 matches the empty index, but column 0 claims one slot.
    assert.throws(
      () => bindSparseQuadraticMatrix({ rows: 1, columns: 2, start: [0, 1, 0], index: [], value: [] }, false),
      /^Error: Invalid quadratic CSC column\.$/,
    );
  });

  test("refuses rows out of range, repeated or below a triangular diagonal", () => {
    const message: RegExp = /^Error: Invalid quadratic CSC row\.$/;
    assert.throws(() => bindSparseQuadraticMatrix({ rows: 1, columns: 1, start: [0, 1], index: [1], value: [] }, false), message);
    assert.throws(() => bindSparseQuadraticMatrix({ rows: 2, columns: 1, start: [0, 2], index: [0, 0], value: [] }, false), message);
    const lower: AutoMovieGeometrySparseQuadratic.IMatrix = { rows: 2, columns: 2, start: [0, 1, 1], index: [1], value: [] };
    assert.throws(() => bindSparseQuadraticMatrix(lower, true), message);
    assert.deepEqual(bindSparseQuadraticMatrix(lower, false).index, [1]);
  });
});
