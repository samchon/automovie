import { describe, expect, it } from "vitest";

import * as AutoMovieGeometryDenseLinearAlgebraOperations from "./AutoMovieGeometryDenseLinearAlgebraOperations";

describe("AutoMovieGeometryDenseLinearAlgebraOperations", () => {
  it("factors basis B into upper-triangular R with R^T R = B^T B", () => {
    const rows = 5;
    const cols = 3;
    const B = new Float64Array([
      1, 2, -1,
      0, -3, 4,
      2, 1, 0.5,
      -1, 0.5, 2,
      3, -1, 1,
    ]);
    const R = AutoMovieGeometryDenseLinearAlgebraOperations.prepareBasisGramFactor(
      B,
      rows,
      cols,
    );
    // Lower triangle must be strictly zero.
    expect(R[1 * cols + 0]).toBe(0);
    expect(R[2 * cols + 0]).toBe(0);
    expect(R[2 * cols + 1]).toBe(0);

    // Check R^T R == B^T B element-wise.
    for (let i = 0; i < cols; ++i) {
      for (let j = 0; j < cols; ++j) {
        let btb = 0;
        for (let r = 0; r < rows; ++r) btb += B[r * cols + i]! * B[r * cols + j]!;
        let rtr = 0;
        for (let k = 0; k < cols; ++k) rtr += R[k * cols + i]! * R[k * cols + j]!;
        expect(Math.abs(rtr - btb)).toBeLessThan(1e-12);
      }
    }
  });

  it("solves rectangular ridge cross-basis transfer with exact targetCols x targetCols damping", () => {
    const rows = 6;
    const sourceCols = 2;
    const targetCols = 3;
    const T = new Float64Array([
      1, 0, 2,
      0, 1, -1,
      2, 1, 0,
      -1, 2, 1,
      0.5, -0.5, 1.5,
      1.5, 0.25, -0.75,
    ]);
    const MTrue = new Float64Array([
      2, -1,
      0.5, 3,
      -1.5, 0.25,
    ]);
    // S = T * MTrue
    const S = new Float64Array(rows * sourceCols);
    for (let r = 0; r < rows; ++r) {
      for (let s = 0; s < sourceCols; ++s) {
        let acc = 0;
        for (let k = 0; k < targetCols; ++k)
          acc += T[r * targetCols + k]! * MTrue[k * sourceCols + s]!;
        S[r * sourceCols + s] = acc;
      }
    }

    const MExact = AutoMovieGeometryDenseLinearAlgebraOperations.solveRidgeCrossBasisTransfer(
      S,
      T,
      rows,
      sourceCols,
      targetCols,
      0,
    );
    expect(MExact).not.toBeNull();
    for (let i = 0; i < MTrue.length; ++i)
      expect(Math.abs(MExact![i]! - MTrue[i]!)).toBeLessThan(1e-12);

    // Verify ridge equation (T^T T + lambda I) M = T^T S for lambda > 0.
    const lambda = 0.25;
    const MRidge = AutoMovieGeometryDenseLinearAlgebraOperations.solveRidgeCrossBasisTransfer(
      S,
      T,
      rows,
      sourceCols,
      targetCols,
      lambda,
    );
    expect(MRidge).not.toBeNull();
    for (let i = 0; i < targetCols; ++i) {
      for (let s = 0; s < sourceCols; ++s) {
        let lhs = lambda * MRidge![i * sourceCols + s]!;
        let rhs = 0;
        for (let r = 0; r < rows; ++r) {
          const ti = T[r * targetCols + i]!;
          rhs += ti * S[r * sourceCols + s]!;
          for (let k = 0; k < targetCols; ++k)
            lhs += ti * T[r * targetCols + k]! * MRidge![k * sourceCols + s]!;
        }
        expect(Math.abs(lhs - rhs)).toBeLessThan(1e-12);
      }
    }
  });
});
