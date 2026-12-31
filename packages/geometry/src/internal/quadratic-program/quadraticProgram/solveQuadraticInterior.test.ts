import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCreateQuadraticFactor } from "@automovie/interface";

import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { equilibrateQuadraticCoefficients } from "../equilibrateQuadraticCoefficients";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";
import { createQuadraticFactor } from "./createQuadraticFactor";
import { solveQuadraticInterior } from "./solveQuadraticInterior";

describe("solveQuadraticInterior", () => {
  const solve = (lower: number[], upper: number[]) => {
    const data = equilibrateQuadraticCoefficients(
      createQuadraticConicProgram({
        diagonal: [2],
        linear: [-4],
        columns: [0, lower.length],
        rowIndices: lower.map((_: number, row: number) => row),
        values: lower.map(() => 1),
        lower,
        upper,
      }),
    );
    return solveQuadraticInterior(
      data,
      new Float64Array(data.n + 2 * data.m),
      lower.length,
    );
  };

  test("solves to the active bound with its signed multiplier", () => {
    // min x^2 - 4 x subject to x <= 1: stationarity 2 x - 4 + y = 0 gives y = +2.
    const result = solve([-QUADRATIC_INFINITY], [1]);
    assert.equal(result.status, 1);
    assert.ok(Math.abs(result.primal[0]! - 1) < 1e-6);
    assert.ok(Math.abs(result.dual[0]! - 2) < 1e-6, `signed dual ${result.dual[0]}`);
    assert.ok(Math.abs(result.dual[0]! * (1 - result.primal[0]!)) < 1e-6, "complementarity");
    assert.ok(Math.abs(result.objective - -3) < 1e-6);
    assert.ok(result.iterations > 0);
  });

  test("reaches the unconstrained minimum past an inactive bound", () => {
    // x = 2 lies inside x <= 5, so the row carries no price.
    const result = solve([-QUADRATIC_INFINITY], [5]);
    assert.equal(result.status, 1);
    assert.ok(Math.abs(result.primal[0]! - 2) < 1e-6);
    assert.ok(Math.abs(result.dual[0]!) < 1e-6);
  });

  test("certifies primal infeasibility of crossed rows", () => {
    // x >= 2 and x <= 1 cannot both hold.
    const result = solve([2, -QUADRATIC_INFINITY], [QUADRATIC_INFINITY, 1]);
    assert.equal(result.status, 2);
  });

  test("preserves bit-exactness across pooled slab resizes (large -> small -> infeasible -> large) and re-entrant nested solves", () => {
    const buildMulti = (dim: number) => {
      const diagonal: number[] = Array.from({ length: dim }, (_, i) => 2 + (i % 3));
      const linear: number[] = Array.from({ length: dim }, (_, i) => -(i + 1));
      const columns: number[] = Array.from({ length: dim + 1 }, (_, i) => i);
      const rowIndices: number[] = Array.from({ length: dim }, (_, i) => i);
      const values: number[] = Array.from({ length: dim }, () => 1);
      const lower: number[] = Array.from({ length: dim }, () => -0.5);
      const upper: number[] = Array.from({ length: dim }, (_, i) => 0.25 * (i + 1));
      return equilibrateQuadraticCoefficients(
        createQuadraticConicProgram({
          diagonal,
          linear,
          columns,
          rowIndices,
          values,
          lower,
          upper,
        }),
      );
    };

    const large = buildMulti(12);
    const small = buildMulti(2);

    const refLarge = solveQuadraticInterior(
      large,
      new Float64Array(large.n + 2 * large.m),
      12,
    );
    const refSmall = solveQuadraticInterior(
      small,
      new Float64Array(small.n + 2 * small.m),
      2,
    );
    assert.equal(refLarge.status, 1);
    assert.equal(refSmall.status, 1);

    // Resize down, trigger infeasibility refusal, then resize back up.
    assert.equal(solve([2, -QUADRATIC_INFINITY], [QUADRATIC_INFINITY, 1]).status, 2);
    const afterSmall = solveQuadraticInterior(
      small,
      new Float64Array(small.n + 2 * small.m),
      2,
    );
    const afterLarge = solveQuadraticInterior(
      large,
      new Float64Array(large.n + 2 * large.m),
      12,
    );

    assert.equal(afterSmall.iterations, refSmall.iterations);
    assert.ok(Object.is(afterSmall.objective, refSmall.objective));
    for (let i: number = 0; i < refSmall.primal.length; ++i)
      assert.ok(Object.is(afterSmall.primal[i], refSmall.primal[i]));

    assert.equal(afterLarge.iterations, refLarge.iterations);
    assert.ok(Object.is(afterLarge.objective, refLarge.objective));
    for (let i: number = 0; i < refLarge.primal.length; ++i)
      assert.ok(Object.is(afterLarge.primal[i], refLarge.primal[i]));

    // Re-entrant nested solve with different dimensions while outer holds pooled slab.
    const innerFactor = createQuadraticFactor(large);
    let nestedResult: ReturnType<typeof solveQuadraticInterior> | undefined;
    let calls: number = 0;
    const reentrantFactor: IAutoMovieCreateQuadraticFactor.IResult = {
      nonzeros: innerFactor.nonzeros,
      update(h) {
        const solver = innerFactor.update(h);
        if (++calls === 2) {
          nestedResult = solveQuadraticInterior(
            small,
            new Float64Array(small.n + 2 * small.m),
            2,
          );
        }
        return solver;
      },
    };
    const outerResult = solveQuadraticInterior(
      large,
      new Float64Array(large.n + 2 * large.m),
      12,
      reentrantFactor,
    );
    assert.ok(nestedResult !== undefined);
    assert.ok(Object.is(nestedResult.objective, refSmall.objective));
    assert.ok(Object.is(outerResult.objective, refLarge.objective));
    for (let i: number = 0; i < refSmall.primal.length; ++i)
      assert.ok(Object.is(nestedResult.primal[i], refSmall.primal[i]));
    for (let i: number = 0; i < refLarge.primal.length; ++i)
      assert.ok(Object.is(outerResult.primal[i], refLarge.primal[i]));
  });
});
