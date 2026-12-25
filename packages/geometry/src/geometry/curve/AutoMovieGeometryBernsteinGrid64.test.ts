import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryBernsteinGrid64 } from "./AutoMovieGeometryBernsteinGrid64";

describe("AutoMovieGeometryBernsteinGrid64", (): void => {
  test("builds Hermite longitudinal grids, evaluates cross-paths and differentiates across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const length: number = 3 * scale;
      // Mixed cross-path degrees: degree 1 end a, degree 2 end b, constant derivatives.
      const a: readonly AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [2 * scale, 0, 0],
      ];
      const b: readonly AutoMovieVector3Tuple[] = [
        [0, 4 * scale, 1 * scale],
        [1 * scale, 5 * scale, 2 * scale],
        [2 * scale, 4 * scale, 1 * scale],
      ];
      const da: readonly AutoMovieVector3Tuple[] = [[0, 1, 0.5]];
      const db: readonly AutoMovieVector3Tuple[] = [[0, 2, -0.5]];

      const grid: AutoMovieBernsteinGrid64 =
        AutoMovieGeometryBernsteinGrid64.hermite(a, b, da, db, length);
      assert.equal(grid.length, 4);
      assert.equal(grid[0]!.length, 3);

      const tol: number = 1e-10 * scale + 1e-11;
      // Endpoint grid values match elevated end curves.
      const v0: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinGrid64.gridValue(grid, 0);
      const v1: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinGrid64.gridValue(grid, 1);
      for (let i: number = 0; i < 3; ++i)
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Math.abs(v0[i]![k]! - grid[0]![i]![k]!) <= tol);
          assert.ok(Math.abs(v1[i]![k]! - b[i]![k]!) <= tol);
        }

      // Outer derivative scaled by 1/length reproduces physical endpoint derivatives da and db.
      const tangentGrid: AutoMovieBernsteinGrid64 =
        AutoMovieGeometryBernsteinGrid64.gridTangent(grid, 1 / length);
      assert.equal(tangentGrid.length, 3);
      const d0: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinGrid64.gridValue(tangentGrid, 0);
      const d1: AutoMovieBernsteinPolynomial64 =
        AutoMovieGeometryBernsteinGrid64.gridValue(tangentGrid, 1);
      for (let i: number = 0; i < 3; ++i)
        for (let k: number = 0; k < 3; ++k) {
          assert.ok(Math.abs(d0[i]![k]! - da[0]![k]!) <= 1e-10);
          assert.ok(Math.abs(d1[i]![k]! - db[0]![k]!) <= 1e-10);
        }
    }
  });
});
