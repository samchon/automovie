import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";
import { prepareSparseQuadraticConic } from "./prepareSparseQuadraticConic";
import { prepareSparseQuadraticNumeric } from "./prepareSparseQuadraticNumeric";

describe("prepareSparseQuadraticNumeric", () => {
  // H = [[1, 1/2], [1/2, 1]] in upper CSC: slots 0 (0,0), 1 (0,1), 2 (1,1).
  // One row x0 + x1 in [-2, 3], bound on both sides. Every magnitude is at
  // most 1 and q = 0, so equilibration keeps unit scales and the cost scale.
  const constraints: AutoMovieGeometrySparseQuadratic.IMatrix = {
    rows: 1,
    columns: 2,
    start: [0, 1, 2],
    index: [0, 0],
    value: [1, 1],
  };
  const problem: AutoMovieGeometrySparseQuadratic.IProblem = {
    hessian: { rows: 2, columns: 2, start: [0, 1, 3], index: [0, 0, 1], value: [1, 0.5, 1] },
    linear: [0, 0],
    constraints,
    lower: [-2],
    upper: [3],
  };
  const conic = prepareSparseQuadraticConic(
    { ...constraints, value: [] },
    2,
    [{ row: 0, column: 1, value: 0 }],
    Uint8Array.of(3),
    2,
    0,
  );
  const numeric = prepareSparseQuadraticNumeric(
    problem,
    conic,
    Float64Array.of(3, 2),
    3,
    [{ column: 1, row: 0, at: 1 }],
    [0, 2],
  );

  test("snapshots the supplied coefficients", () => {
    assert.deepEqual(Array.from(numeric.p), [1, 0.5, 1]);
    assert.deepEqual(Array.from(numeric.a), [1, 1]);
    assert.deepEqual(Array.from(numeric.q), [0, 0]);
  });

  test("negates the lower-side copy of each constraint entry", () => {
    assert.deepEqual(Array.from(numeric.scaled.values), [1, -1, 1, -1]);
  });

  test("splits the Hessian into its diagonal and edges", () => {
    assert.deepEqual(Array.from(numeric.scaled.p), [1, 1]);
    assert.deepEqual(numeric.scaled.edges, [{ row: 0, column: 1, value: 0.5 }]);
  });

  test("keeps the right-hand side and records each row-scale round", () => {
    assert.deepEqual(Array.from(numeric.scaled.b), [3, 2]);
    assert.equal(numeric.scaled.normb, 3);
    assert.equal(numeric.rowScales.length, 10);
    assert.deepEqual(Array.from(numeric.rowScales[0]!), [1, 1]);
  });
});
