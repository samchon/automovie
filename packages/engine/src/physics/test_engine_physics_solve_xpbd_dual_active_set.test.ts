import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/**
 * Pin the diagonal quadratic minimum and the preferred active rows.
 *
 * Scenarios:
 *
 * 1. Sparse equalities and inequalities yield the same unique minimum in
 *    either activation order. A preferred row changes the active row order.
 * 2. A preferred inequality is dropped when it becomes slack at the minimum.
 * 3. Conflicting dependent equalities and opposing inequalities refuse.
 */
export function test_engine_physics_solve_xpbd_dual_active_set(): void {
  const projection: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetProblem = {
    diagonal: [2, 3, 5, 7],
    linear: [1, -2, -12, -21],
    equalities: [
      { indices: [2, 0, 2], weights: [2, 1, -1], value: 4 },
      { indices: [0, 2], weights: [2, 2], value: 8 },
    ],
    inequalities: [
      { indices: [1], weights: [1], value: 2 },
      { indices: [3], weights: [1], value: 4 },
      { indices: [0], weights: [1], value: 0.5 },
      { indices: [1, 3], weights: [1, 1], value: 5 },
    ],
    prefer: [],
  };
  // At (1, 2, 3, 4) all rows hold and the gradient (3, 4, 3, 7) is
  // the equality normal times 3 plus active inequality normals times 4 and 7.
  expectMinimum(projection, [1, 2, 3, 4], [0, 1]);
  expectMinimum({ ...projection, prefer: [2, 1, 1] }, [1, 2, 3, 4], [1, 0]);

  // The closest point to the origin on x + y >= 4 is (2, 2), where
  // x >= 1 is slack even though the solver is asked to activate it first.
  expectMinimum(
    {
      diagonal: [1, 1],
      linear: [0, 0],
      equalities: [],
      inequalities: [
        { indices: [0], weights: [1], value: 1 },
        { indices: [0, 1], weights: [1, 1], value: 4 },
      ],
      prefer: [0],
    },
    [2, 2],
    [1],
  );

  assert.equal(
    AutoMovieEnginePhysics.solveXpbdDualActiveSet({
      ...projection,
      equalities: [
        projection.equalities[0]!,
        { indices: [0, 2], weights: [2, 2], value: 9 },
      ],
    }),
    null,
    "dependent equalities with incompatible right-hand sides",
  );
  assert.equal(
    AutoMovieEnginePhysics.solveXpbdDualActiveSet({
      diagonal: [1],
      linear: [0],
      equalities: [],
      inequalities: [
        { indices: [0], weights: [1], value: 2 },
        { indices: [0], weights: [-1], value: -1 },
      ],
      prefer: [0],
    }),
    null,
    "the bounds x >= 2 and x <= 1",
  );
}

const TOLERANCE: number = 1e-10;

function expectMinimum(
  problem: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetProblem,
  expected: readonly number[],
  active: readonly number[],
): void {
  const solved: AutoMovieEnginePhysics.ISolveXpbdDualActiveSetResult | null =
    AutoMovieEnginePhysics.solveXpbdDualActiveSet(problem);
  assert.ok(solved, "the program has a unique feasible minimum");
  assert.equal(solved.primal.length, expected.length);
  for (const [coordinate, value] of expected.entries())
    assert.ok(
      nclose(solved.primal[coordinate]!, value, TOLERANCE),
      `minimum coordinate ${coordinate}: ${solved.primal[coordinate]} vs ${value}`,
    );
  assert.deepEqual(solved.active, active);
}
