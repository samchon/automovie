import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieSimplexAtom, IAutoMovieSimplexMinimum } from "@automovie/interface";

import { minimizeSimplexQuadratic } from "./minimizeSimplexQuadratic";

describe("minimizeSimplexQuadratic", () => {
  const budget = { maxIterations: 200, maxEntries: 1000, maxWork: 1_000_000 };

  test("balances two opposite atoms at the origin", () => {
    // ½(λ1 - λ2)² on the simplex is least at λ = (½, ½) with value 0.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [1], offset: 0 },
      { indices: [0], values: [-1], offset: 0 },
    ];
    const found: IAutoMovieSimplexMinimum = minimizeSimplexQuadratic(1, atoms, 1e-12, budget);
    assert.equal(found.converged, true);
    assert.ok(Math.abs(found.weights[0]! - 0.5) <= 1e-6 && Math.abs(found.objective) <= 1e-12);
  });

  test("finds the nearest point of a segment to the origin", () => {
    // The segment from (2, 0) to (0, 2) is nearest the origin at (1, 1), value 1.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [2], offset: 0 },
      { indices: [1], values: [2], offset: 0 },
    ];
    const found: IAutoMovieSimplexMinimum = minimizeSimplexQuadratic(2, atoms, 1e-12, budget);
    assert.ok(Math.abs(found.objective - 1) <= 1e-9 && found.gap <= 1e-12);
    assert.ok(Math.abs(found.aggregate[0]! - 1) <= 1e-6 && Math.abs(found.aggregate[1]! - 1) <= 1e-6);
  });

  test("lets the affine offsets choose a vertex", () => {
    // Identical atoms differ only by offset; all mass goes to the cheaper one.
    const atoms: IAutoMovieSimplexAtom[] = [
      { indices: [0], values: [1], offset: 3 },
      { indices: [0], values: [1], offset: 1 },
    ];
    const found: IAutoMovieSimplexMinimum = minimizeSimplexQuadratic(1, atoms, 1e-12, budget);
    assert.deepEqual(found.weights, [0, 1]);
    assert.equal(found.objective, 1.5);
  });

  test("charges every unit of work it reports", () => {
    let charged: number = 0;
    const found: IAutoMovieSimplexMinimum = minimizeSimplexQuadratic(
      1,
      [{ indices: [0], values: [1], offset: 0 }, { indices: [0], values: [-1], offset: 0 }],
      1e-12,
      budget,
      (work: number): void => void (charged += work),
    );
    assert.equal(charged, found.work);
  });

  test("refuses unsorted coordinates and nonpositive tolerances", () => {
    assert.throws(() => minimizeSimplexQuadratic(2, [{ indices: [1, 0], values: [1, 1], offset: 0 }], 1e-9, budget));
    assert.throws(() => minimizeSimplexQuadratic(1, [{ indices: [0], values: [1], offset: 0 }], 0, budget));
    assert.throws(() => minimizeSimplexQuadratic(1, [{ indices: [2], values: [1], offset: 0 }], 1e-9, budget));
  });
});
