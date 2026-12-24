import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieConstraintError,
  IAutoMovieResult,
  IAutoMovieSimplexAtom,
} from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { minimizeSimplexQuadratic } from "./minimizeSimplexQuadratic";

describe("minimizeSimplexQuadratic", () => {
  const budget = { maxIterations: 200, maxEntries: 1000, maxWork: 1_000_000 };

  test("balances two opposite atoms at the origin", () => {
    // ½(λ1 - λ2)² on the simplex is least at λ = (½, ½) with value 0.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [1], offset: 0 },
      { indices: [0], values: [-1], offset: 0 },
    ];
    const result = minimizeSimplexQuadratic(1, atoms, 1e-12, budget);
    assert.ok(result.success);
    const found = result.value;
    assert.equal(found.converged, true);
    assert.ok(Math.abs(found.weights[0]! - 0.5) <= 1e-6 && Math.abs(found.objective) <= 1e-12);
  });

  test("finds the nearest point of a segment to the origin", () => {
    // The segment from (2, 0) to (0, 2) is nearest the origin at (1, 1), value 1.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [2], offset: 0 },
      { indices: [1], values: [2], offset: 0 },
    ];
    const result = minimizeSimplexQuadratic(2, atoms, 1e-12, budget);
    assert.ok(result.success);
    const found = result.value;
    assert.ok(Math.abs(found.objective - 1) <= 1e-9 && found.gap <= 1e-12);
    assert.ok(Math.abs(found.aggregate[0]! - 1) <= 1e-6 && Math.abs(found.aggregate[1]! - 1) <= 1e-6);
  });

  test("lets the affine offsets choose a vertex", () => {
    // Identical atoms differ only by offset; all mass goes to the cheaper one.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [1], offset: 3 },
      { indices: [0], values: [1], offset: 1 },
    ];
    const result = minimizeSimplexQuadratic(1, atoms, 1e-12, budget);
    assert.ok(result.success);
    const found = result.value;
    assert.deepEqual(found.weights, [0, 1]);
    assert.equal(found.objective, 1.5);
  });

  test("charges every reported unit of work to a void observer", (): void => {
    let charged: number = 0;
    const incidental: Pick<IAutoMovieResult.IFailure<null, IAutoMovieConstraintError>, "success"> = { success: false };
    const observe: (work: number) => void = (work: number): typeof incidental => {
      charged += work;
      return incidental;
    };
    const result: ReturnType<typeof AutoMovieGeometryMath.minimizeSimplexQuadratic> =
      AutoMovieGeometryMath.minimizeSimplexQuadratic(
        1,
        [{ indices: [0], values: [1], offset: 0 }, { indices: [0], values: [-1], offset: 0 }],
        1e-12,
        budget,
        observe,
      );
    assert.ok(result.success);
    assert.equal(charged, result.value.work);
  });

  test("stops at each declined charge and retains the caller's finding", (): void => {
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [1], offset: 0 },
      { indices: [0], values: [-1], offset: 0 },
    ];
    const error: IAutoMovieConstraintError = {
      domain: "constraint",
      kind: "coverage",
      severity: "error",
      path: "$input.budget",
      value: 0,
      expected: "Work available for the next solver operation",
      reason: "The caller has no budget for this operation",
      fix: "Allocate more work",
    };
    for (const limit of [1, 2, 3, 4, 5]) {
      let pulses: number = 0;
      const result: ReturnType<typeof AutoMovieGeometryMath.minimizeSimplexQuadratic<IAutoMovieConstraintError>> =
        AutoMovieGeometryMath.minimizeSimplexQuadratic(1, atoms, 1e-12, budget, {
          charge(): IAutoMovieResult<null, IAutoMovieConstraintError> {
            return ++pulses < limit
              ? { success: true, value: null }
              : { success: false, value: null, errors: [error] };
          },
        });
      assert.ok(!result.success);
      assert.equal(result.value, null);
      assert.equal(result.errors[0], error);
      assert.equal(pulses, limit);
    }
  });

  test("refuses unsorted coordinates and nonpositive tolerances", () => {
    assert.throws(() => minimizeSimplexQuadratic(2, [{ indices: [1, 0], values: [1, 1], offset: 0 }], 1e-9, budget));
    assert.throws(() => minimizeSimplexQuadratic(1, [{ indices: [0], values: [1], offset: 0 }], 0, budget));
    assert.throws(() => minimizeSimplexQuadratic(1, [{ indices: [2], values: [1], offset: 0 }], 1e-9, budget));
  });

  test("converges on a 128-atom 64-dimensional sparse simplex quadratic problem", () => {
    const width: number = 64;
    const atomCount: number = 128;
    const atoms: IAutoMovieSimplexAtom[] = [];
    for (let a: number = 0; a < atomCount; ++a) {
      const indices: number[] = [];
      const values: number[] = [];
      for (let k: number = 0; k < 8; ++k) {
        const idx: number = (a * 3 + k * 7) % width;
        if (!indices.includes(idx)) indices.push(idx);
      }
      indices.sort((x: number, y: number): number => x - y);
      for (let k: number = 0; k < indices.length; ++k) {
        values.push(Math.sin((a + 1) * 0.37 + indices[k]! * 0.19));
      }
      atoms.push({ indices, values, offset: 0.05 * Math.cos(a * 0.23) });
    }
    const largeBudget = {
      maxIterations: 2000,
      maxEntries: 50_000,
      maxWork: 200_000_000,
    };
    const result = minimizeSimplexQuadratic(width, atoms, 1e-4, largeBudget);
    assert.ok(result.success);
    assert.equal(result.value.converged, true);
    // The objective is convex, so no weights lie farther below than the prices at these ones say.
    const weights: readonly number[] = result.value.weights;
    assert.ok(weights.every((weight: number): boolean => weight >= 0));
    assert.ok(Math.abs(weights.reduce((sum: number, weight: number): number => sum + weight, 0) - 1) <= 1e-12);
    const mean: number[] = new Array<number>(width).fill(0);
    atoms.forEach(({ indices, values }, a: number): void =>
      indices.forEach((index: number, k: number): void => { mean[index]! += weights[a]! * values[k]!; }));
    const prices: number[] = atoms.map(({ indices, values, offset }): number =>
      indices.reduce((sum: number, index: number, k: number): number => sum + values[k]! * mean[index]!, offset));
    const paid: number = prices.reduce((sum: number, price: number, a: number): number => sum + weights[a]! * price, 0);
    const above: number = paid - Math.min(...prices);
    assert.ok(above <= 1e-4 + 1e-12, `${above} above the least value`);
  });
});
