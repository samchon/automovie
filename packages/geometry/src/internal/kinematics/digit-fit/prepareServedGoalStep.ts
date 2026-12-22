import { prepareDenseCholesky } from "../../dense-linear-algebra/prepareDenseCholesky";
import type { IActiveSetLdpResult } from "./IActiveSetLdpResult";
import type { IServedGoalStep } from "./IServedGoalStep";
import type { IServedGoalStepProps } from "./IServedGoalStepProps";
import { solveActiveSetLdp } from "./solveActiveSetLdp";

/**
 * Prepare the damped step of a goal below a served primary level.
 *
 * The step is one strictly convex program in the goal's own metric,
 * `min_h |J2 h + r2|^2 + h^T D h` with `J1 h = 0` and `C h + c <= 0`, so the
 * higher level holds exactly (Escande, Mansard and Wieber 2014, section 1.3). No
 * step at all always meets it. An equality is its two inequalities.
 *
 * A curved row is violated by the square of a step along it. `restore` answers
 * with the least correction that meets the rows at the trial, as a generalized
 * reduced gradient method returns to its constraints and as the second-order
 * correction of sequential quadratic programming does (scipy v1.14.1,
 * BSD-3-Clause, `optimize/_trustregion_constr/equality_constrained_sqp.py`,
 * `y = -Y.dot(b_next)`).
 */
export function prepareServedGoalStep(
  props: IServedGoalStepProps,
): IServedGoalStep | null {
  const { goal, residual, primary, inequalityRows, free, lower, ldl } = props;
  const m: number = free.length;
  const solve = prepareDenseCholesky(props.gram, props.damping, lower);
  if (solve === null) return null;
  const rows: readonly (readonly number[])[] = [
    ...primary,
    ...primary.map((row) => row.map((slope) => -slope)),
    ...inequalityRows,
  ];
  const held: readonly number[] = primary.map(() => 0);
  let answer: ((right: readonly number[]) => number[]) | null | undefined;

  /**
   * The part of a primary change the rows can undo: what the primary's own
   * damped step removes. Where rows outnumber the variables they turn, no
   * correction reaches the whole of it, and a program that asked would conflict.
   */
  function answerable(level: readonly number[]): readonly number[] | null {
    answer ??= prepareDenseCholesky(
      props.primaryGram,
      props.primaryDamping,
      props.primaryLower,
    );
    if (answer === null) return null;
    const right: number[] = new Array<number>(m).fill(0);
    for (const [r, row] of primary.entries())
      for (let p: number = 0; p < m; ++p)
        right[p] = right[p]! + row[free[p]!]! * level[r]!;
    const removed: number[] = answer(right);
    return primary.map((row) =>
      removed.reduce((sum, value, p) => sum + row[free[p]!]! * value, 0),
    );
  }

  function nearest(
    from: readonly number[],
    level: readonly number[],
    inequalities: readonly number[],
  ): number[] | null {
    const solved: IActiveSetLdpResult = solveActiveSetLdp(
      m,
      lower,
      from,
      rows,
      free,
      [...level, ...level.map((value) => -value), ...inequalities],
      ldl,
    );
    return solved.status === "optimal" ? solved.h : null;
  }

  return {
    step(): number[] | null {
      const right: number[] = new Array<number>(m).fill(0);
      for (const [r, row] of goal.entries())
        for (let p: number = 0; p < m; ++p)
          right[p] = right[p]! - row[p]! * residual[r]!;
      return nearest(solve(right), held, props.inequalities);
    },
    restore(level, inequalities): number[] | null {
      const returned: readonly number[] | null =
        level === null ? held : answerable(level);
      return returned === null
        ? null
        : nearest(new Array<number>(m).fill(0), returned, inequalities);
    },
  };
}
