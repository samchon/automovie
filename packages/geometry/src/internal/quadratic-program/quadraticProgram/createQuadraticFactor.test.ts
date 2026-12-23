import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { assembleQuadraticProgram } from "./assembleQuadraticProgram";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { createQuadraticFactor } from "./createQuadraticFactor";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";

/**
 * Minimize x0^2 + 4 x1^2 subject to x0 + x1 = 3. The KKT system [[2, 0, 1],
 * [0, 8, 1], [1, 1, -c]] against (0, 0, 3) solves at cone diagonal c = 0 to
 * (2.4, 0.6, -4.8) and at c = 1 to (12 / 13, 3 / 13, -24 / 13).
 */
const BASE: readonly number[] = [2.4, 0.6, -4.8];
const RHS: Float64Array = Float64Array.of(0, 0, 3);

describe("createQuadraticFactor", () => {
  test("refuses a right-hand side of the wrong dimension", () => {
    const solve = factor().update(Float64Array.of(0));
    assert.equal(solve!(RHS.subarray(0, 2)), undefined);
  });

  test("gives each owner and each cone diagonal its own numerical factor", () => {
    const first = factor();
    const other = factor();
    const firstSolve = first.update(Float64Array.of(0))!;
    const otherSolve = other.update(Float64Array.of(0))!;
    // Overwriting a returned vector changes neither factor.
    firstSolve(RHS)![0] = 999;
    close(firstSolve(RHS), BASE);
    close(otherSolve(RHS), BASE);
    close(first.update(Float64Array.of(1))!(RHS), [12 / 13, 3 / 13, -24 / 13]);
    close(firstSolve(RHS), BASE);
    close(otherSolve(RHS), BASE);
    close(first.update(Float64Array.of(0))!(RHS), BASE);
  });

  test("keeps linear storage for the tree graph of a 2048-variable chain", () => {
    const size: number = 2048;
    const chain = createQuadraticFactor(conic({
      diagonal: new Array<number>(size).fill(1),
      linear: new Array<number>(size).fill(-2),
      rows: [
        ...Array.from({ length: size - 1 }, (_, i: number) => ({
          indices: [i, i + 1], weights: [1, -1], lower: 0, upper: 0,
        })),
        ...Array.from({ length: size }, (_, i: number) => ({
          indices: [i], weights: [1], lower: -10, upper: 10,
        })),
      ],
    }));
    assert.ok(chain.nonzeros <= 4 * size, `${chain.nonzeros} nonzeros`);
  });

  test("refines a mixed factor to distinct right-hand sides after another diagonal is prepared", () => {
    // The maximum absolute row sum is 15. A signed diagonal shift of at least
    // 1e-8 moves the first solution by more than 2e-9, so 1e-10 needs refinement.
    const mixed = createQuadraticFactor({
      ...conic({
        diagonal: [4, 8, 6],
        linear: [0, 0, 0],
        rows: [
          { indices: [0, 1, 2], weights: [1, -2, 1], lower: 0, upper: 0 },
          { indices: [1, 2], weights: [2, -1], lower: null, upper: 1 },
        ],
      }),
      edges: [
        { row: 0, column: 1, value: 1 },
        { row: 0, column: 2, value: -1 },
        { row: 1, column: 2, value: 2 },
      ],
    });
    const original = mixed.update(Float64Array.of(0, 2))!;
    const updated = mixed.update(Float64Array.of(0, 1))!;
    const solution: number[] = [1, -2, 3, 4, -1];
    close(original(Float64Array.of(3, -19, 18, 8, -5)), solution);
    close(updated(Float64Array.of(3, -19, 18, 8, -6)), solution);
    close(original(Float64Array.of(-10, 16, -1, -4, -2)), [-2, 1, 0, -3, 2]);
    close(original(Float64Array.of(3, -19, 18, 8, -5)), solution);
  });
});

function conic(input: IAutoMovieSolveQuadraticProgram.IInput) {
  return createQuadraticConicProgram(assembleQuadraticProgram(input));
}

function factor(): IAutoMovieCreateQuadraticFactor.IResult {
  return createQuadraticFactor(conic({
    diagonal: [2, 8],
    linear: [0, 0],
    rows: [{ indices: [0, 1], weights: [1, 1], lower: 3, upper: 3 }],
  }));
}

function close(actual: Float64Array | undefined, expected: readonly number[]): void {
  assert.ok(actual !== undefined, "the factor solved");
  assert.equal(actual.length, expected.length);
  actual.forEach((value: number, i: number): void => {
    assert.ok(Math.abs(value - expected[i]!) <= 1e-10, `component ${i}: ${value}`);
  });
}
