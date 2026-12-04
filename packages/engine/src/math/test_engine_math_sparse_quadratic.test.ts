import { AutoMovieEngineSparseQuadratic } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * Clarabel's basic_qp.rs feasible problem and numeric updates on its graph.
 *
 * Scenarios:
 * 1. The active sum and upper bound give (0.3, 0.7) and cost 1.88.
 * 2. Rewrite a finite bound in place and keep the unrestricted minimum on
 *    the equality, (0.25, 0.75) at cost 1.875.
 * 3. Remove that equality by clearing both finite sides, then restore it.
 * 4. Rewrite each of the Hessian, constraint matrix and linear objective
 *    in place. Each change must reach the numeric solver.
 * 5. Change P, A and the bounds. The equality fixes x+y=1 and the
 *    unconstrained minimum on that line is x=y=0.5 with cost 1.5.
 * 6. Restore the first problem after infeasible and unbounded solves.
 * 7. Swap an upper-only row for a lower-only row of the same size, clear
 *    both bounds, then restore the first side on the same prepared pattern.
 * 8. Open a fixed row into a finite interval and fix it again without
 *    removing either endpoint.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the coefficient, right-hand-side and bound-side updates and their expected effect on primal and objective values.
 * @evidence contracts/development/testing.md#behavioral-verification Read primal solutions, objective values and refusals through the prepared solver while updating coefficients and bound sides.
 * @evidence contracts/development/testing.md#independent-expectations The one-variable objective is `(x - 2)^2 - 4`; its minimiser is the permitted point nearest 2 for each interval.
 */
export function test_engine_math_sparse_quadratic(): void {
  const hessian = {
    rows: 2,
    columns: 2,
    start: [0, 1, 3],
    index: [0, 0, 1],
    value: [4, 1, 2],
  };
  const constraints = {
    rows: 3,
    columns: 2,
    start: [0, 2, 4],
    index: [0, 1, 0, 2],
    value: [1, 1, 1, 1],
  };
  const original = {
    hessian,
    constraints,
    linear: [1, 1],
    lower: [1, 0, 0],
    upper: [1, 0.7, 0.7],
  };
  const prepared = AutoMovieEngineSparseQuadratic.prepare(original);
  function check(
    problem: AutoMovieEngineSparseQuadratic.IProblem,
    x: number,
    y: number,
    cost: number,
  ): void {
    const solved = prepared.solve(problem);
    if (!solved.success) throw new Error(solved.type);
    TestValidator.predicate(
      "primal and objective",
      () =>
        Math.max(
          Math.abs(solved.x[0]! - x),
          Math.abs(solved.x[1]! - y),
          Math.abs(solved.cost - cost),
        ) < 1e-7,
    );
  }
  check(original, 0.3, 0.7, 1.88);
  original.upper[2] = 0.9;
  check(original, 0.25, 0.75, 1.875);
  original.upper[2] = 0.7;
  check(original, 0.3, 0.7, 1.88);

  original.lower[0] = -Infinity;
  original.upper[0] = Infinity;
  check(original, 0, 0, 0);
  original.lower[0] = 1;
  original.upper[0] = 1;
  check(original, 0.3, 0.7, 1.88);

  hessian.value[0] = 2;
  check(original, 0.5, 0.5, 1.75);
  hessian.value[0] = 4;
  check(original, 0.3, 0.7, 1.88);
  constraints.value[2] = 2;
  check(original, 0, 0.5, 0.75);
  constraints.value[2] = 1;
  check(original, 0.3, 0.7, 1.88);
  original.linear[1] = 2;
  check(original, 0.5, 0.5, 2.5);
  original.linear[1] = 1;
  check(original, 0.3, 0.7, 1.88);

  check(
    {
      ...original,
      hessian: { ...hessian, value: [2, 0, 2] },
      constraints: { ...constraints, value: [2, 1, 2, 1] },
      lower: [2, -Infinity, -Infinity],
      upper: [2, Infinity, Infinity],
    },
    0.5,
    0.5,
    1.5,
  );
  const impossible = prepared.solve({ ...original, upper: [1, 0.2, 0.2] });
  TestValidator.predicate(
    "infeasible intersection",
    () => !impossible.success && impossible.type === "infeasible",
  );
  // Along (-t,t), the rank-one quadratic vanishes and q'x = -2t.
  const ray = prepared.solve({
    ...original,
    hessian: { ...hessian, value: [1, 1, 1] },
    linear: [1, -1],
    lower: [-Infinity, -Infinity, -Infinity],
    upper: [1, 1, Infinity],
  });
  TestValidator.predicate(
    "unbounded recession direction",
    () => !ray.success && ray.type === "unbounded",
  );
  check(original, 0.3, 0.7, 1.88);

  const column = {
    rows: 1,
    columns: 1,
    start: [0, 1],
    index: [0],
    value: [1],
  };
  const one = {
    hessian: { ...column, value: [2] },
    constraints: column,
    linear: [-4],
  };
  const solveOne = AutoMovieEngineSparseQuadratic.prepare(one).solve;
  for (const [lower, upper, expected, cost] of [
    [1, 1, 1, -3],
    [1, 3, 2, -4],
    [2.5, 2.5, 2.5, -3.75],
    [-Infinity, 1, 1, -3],
    [3, Infinity, 3, -3],
    [-Infinity, Infinity, 2, -4],
    [-Infinity, 1, 1, -3],
  ] as const) {
    const solved = solveOne({ ...one, lower: [lower], upper: [upper] });
    TestValidator.predicate(
      "rebound one-variable cone and objective",
      () =>
        solved.success &&
        Math.abs(solved.x[0]! - expected) < 1e-7 &&
        Math.abs(solved.cost - cost) < 1e-7,
    );
  }
}
