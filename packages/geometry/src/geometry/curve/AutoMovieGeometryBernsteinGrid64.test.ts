import type {
  AutoMovieBernsteinGrid64,
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryBernsteinGrid64 } from "./AutoMovieGeometryBernsteinGrid64";

describe("AutoMovieGeometryBernsteinGrid64", (): void => {
  test("reads only the requested grid rows and reproduces affine paths at any degree", () => {
    for (const count of [1, 4, 8, 16]) {
      let reads = 0;
      const grid: AutoMovieBernsteinGrid64 = Array.from({ length: count }, (_, j) =>
        new Proxy(Array.from({ length: 4 }, (_, i): AutoMovieVector3Tuple => [i, j, 2 * i + j]), {
          get(row, key, receiver) {
            if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
            return Reflect.get(row, key, receiver);
          },
        }),
      );
      for (const t of [0, 0.25, 1]) {
        reads = 0;
        const path = AutoMovieGeometryBernsteinGrid64.gridValue(grid, t);
        assert.equal(reads, 4 * (t === 0 || t === 1 ? 1 : count));
        const y = t * (count - 1);
        assert.deepEqual(path, [0, 1, 2, 3].map(i => [i, y, 2 * i + y]));
        path[0]![0] = 25;
        assert.equal(grid[0]![0]![0], 0);
      }
    }
  });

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

    // Single-row constant grid tangent is empty; equal-degree hermite reads each input once with edit/undo parity.
    assert.deepEqual(AutoMovieGeometryBernsteinGrid64.gridTangent([[[1, 2, 3], [4, 5, 6]]], 1), []);
    let aReads = 0;
    let daReads = 0;
    const aEq: AutoMovieVector3Tuple[] = [[0, 0, 0], [1, 0, 0], [2, 0, 0]];
    const bEq: AutoMovieVector3Tuple[] = [[0, 2, 0], [1, 2, 0], [2, 2, 0]];
    const daEq: AutoMovieVector3Tuple[] = [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
    const dbEq: AutoMovieVector3Tuple[] = [[0, 1, 0], [0, 1, 0], [0, 1, 0]];
    const pA = new Proxy(aEq, {
      get(r, k, rec) {
        if (typeof k === "string" && /^\d+$/.test(k)) ++aReads;
        return Reflect.get(r, k, rec);
      },
    });
    const pDa = new Proxy(daEq, {
      get(r, k, rec) {
        if (typeof k === "string" && /^\d+$/.test(k)) ++daReads;
        return Reflect.get(r, k, rec);
      },
    });
    const h0 = AutoMovieGeometryBernsteinGrid64.hermite(pA, bEq, pDa, dbEq, 3);
    assert.equal(aReads, 3);
    assert.equal(daReads, 3);
    // Edit and undo parity.
    aEq[0]![1] = 5;
    const hEdit = AutoMovieGeometryBernsteinGrid64.hermite(aEq, bEq, daEq, dbEq, 3);
    assert.notDeepEqual(hEdit, h0);
    aEq[0]![1] = 0;
    assert.deepEqual(AutoMovieGeometryBernsteinGrid64.hermite(aEq, bEq, daEq, dbEq, 3), h0);
  });

  test("keeps the end rates of a linear grid over the smallest station width", () => {
    // A rise of three units of 2^-74 in 2^-1074 gives a rate of 3 * 2^1000.
    const unit: number = 2 ** -74;
    const rate: AutoMovieVector3Tuple[] = [[0, 0, 3 * 2 ** 1000]];
    const grid = AutoMovieGeometryBernsteinGrid64.hermite(
      [[0, 0, 0], [1, 0, 0]],
      [[0, 0, 3 * unit], [1, 0, 3 * unit]],
      rate,
      rate,
      Number.MIN_VALUE,
    );
    assert.deepEqual(grid, [0, 1, 2, 3].map((k) => [[0, 0, k * unit], [1, 0, k * unit]]));
  });
});
