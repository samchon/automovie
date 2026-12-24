import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import { admitQuadraticProgram } from "./admitQuadraticProgram";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

const input = (
  rows: IAutoMovieQuadraticRow[],
  diagonal: number[] = [1, 0],
  linear: number[] = [0, 0],
): IAutoMovieSolveQuadraticProgram.IInput => ({ diagonal, linear, rows });

describe("admitQuadraticProgram", () => {
  test("admits a complete program with nullable and inactive rows", () => {
    admitQuadraticProgram(
      input([
        { indices: [0, 1], weights: [1, 2], lower: -1, upper: 1 },
        { indices: [1], weights: [3], lower: null, upper: null },
        { indices: [0], weights: [1], lower: 2, upper: 2 },
      ]),
    );
  });

  test("refuses a program without variables", () => {
    assert.throws(() => admitQuadraticProgram(input([], [], [])), /positive int32 variable dimensions/);
  });

  test("refuses mismatched vectors and a negative diagonal", () => {
    assert.throws(() => admitQuadraticProgram(input([], [1, 0], [0])), /dimensions must agree/);
    assert.throws(
      () => admitQuadraticProgram({ ...input([]), initial: [0] }),
      /dimensions must agree/,
    );
    assert.throws(() => admitQuadraticProgram(input([], [1, -1])), /^Error: Quadratic diagonal must be nonnegative\.$/);
  });

  test("refuses repeated and out-of-range row indices", () => {
    const message: RegExp = /^Error: Quadratic row needs unique in-range integer indices\.$/;
    assert.throws(() => admitQuadraticProgram(input([{ indices: [1, 1], weights: [1, 1], lower: 0, upper: 1 }])), message);
    assert.throws(() => admitQuadraticProgram(input([{ indices: [2], weights: [1], lower: 0, upper: 1 }])), message);
    assert.throws(() => admitQuadraticProgram(input([{ indices: [-1], weights: [1], lower: 0, upper: 1 }])), message);
  });

  test("admits the same index again in a later row", () => {
    admitQuadraticProgram(
      input([
        { indices: [0], weights: [1], lower: 0, upper: 1 },
        { indices: [0], weights: [2], lower: 0, upper: 1 },
      ]),
    );
  });

  test("refuses reversed bounds and sentinel endpoints", () => {
    assert.throws(
      () => admitQuadraticProgram(input([{ indices: [0], weights: [1], lower: 2, upper: 1 }])),
      /^Error: Quadratic interval bounds must be ordered\.$/,
    );
    assert.throws(
      () => admitQuadraticProgram(input([{ indices: [0], weights: [1], lower: null, upper: 1e30 }])),
      /smaller than 1e30/,
    );
  });
});
