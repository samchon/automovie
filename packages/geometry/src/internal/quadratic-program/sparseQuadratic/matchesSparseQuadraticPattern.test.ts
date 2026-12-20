import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieGeometrySparseQuadratic } from "../../../math/optimization/AutoMovieGeometrySparseQuadratic";
import { matchesSparseQuadraticPattern } from "./matchesSparseQuadraticPattern";

describe("matchesSparseQuadraticPattern", () => {
  const pattern: AutoMovieGeometrySparseQuadratic.IMatrix = {
    rows: 2,
    columns: 2,
    start: [0, 1, 2],
    index: [0, 1],
    value: [],
  };

  test("accepts the same pattern with one value per slot", () => {
    assert.equal(matchesSparseQuadraticPattern(pattern, { ...pattern, value: [3, 4] }), true);
  });

  test("refuses a changed dimension, start, index or value count", () => {
    const filled: AutoMovieGeometrySparseQuadratic.IMatrix = { ...pattern, value: [3, 4] };
    assert.equal(matchesSparseQuadraticPattern(pattern, { ...filled, rows: 3 }), false);
    assert.equal(matchesSparseQuadraticPattern(pattern, { ...filled, start: [0, 2, 2] }), false);
    assert.equal(matchesSparseQuadraticPattern(pattern, { ...filled, index: [1, 1] }), false);
    assert.equal(matchesSparseQuadraticPattern(pattern, { ...filled, value: [3] }), false);
  });
});
