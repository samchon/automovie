import { HUMAN_SEQUENTIAL_CONVEX_EPSILON } from "./HUMAN_SEQUENTIAL_CONVEX_EPSILON";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";
import type { IHumanSequentialConvexObjective } from "./IHumanSequentialConvexObjective";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import { prepareHumanForwardRows } from "./prepareHumanForwardRows";
import { readHumanPositivePart } from "./readHumanPositivePart";

/**
 * Convexify one cost as sco does (tesseract-robotics/trajopt 23335de0,
 * `trajopt_sco/src/modeling_utils.cpp`).
 *
 * @param cost The cost.
 * @param all Every variable of the problem, for a cost that names none.
 * @returns The reader of the convex cost about a point.
 */
export function prepareHumanConvexCost(
  cost: IHumanSequentialConvexCost,
  all: readonly number[],
): (x: readonly number[]) => readonly IHumanSequentialConvexObjective[] {
  const variables: readonly number[] = cost.variables ?? all;
  if (cost.type === "squared") return prepareSquared(cost, variables);
  return cost.full
    ? prepareFull(cost.f, variables)
    : prepareDiagonal(cost.f, variables);
}

/**
 * `CostFromErrFunc::convex` with `SQUARED`: each linearised error squared,
 * which is Gauss-Newton's model.
 */
function prepareSquared(
  cost: IHumanSequentialConvexCost.IError,
  variables: readonly number[],
): (x: readonly number[]) => readonly IHumanSequentialConvexObjective[] {
  const linearise: (
    x: readonly number[],
  ) => readonly IHumanSequentialConvexRow[] =
    cost.linearise ?? prepareHumanForwardRows(cost.g, variables);
  return (x: readonly number[]): readonly IHumanSequentialConvexObjective[] =>
    linearise(x).flatMap(
      (
        { value, index, slope }: IHumanSequentialConvexRow,
        k: number,
      ): IHumanSequentialConvexObjective[] => {
        const weight: number = cost.weights?.[k] ?? 1;
        if (weight === 0) return [];
        return [
          {
            value: weight * value * value,
            index,
            gradient: slope.map(
              (s: number): number => 2 * weight * value * s,
            ),
            curvature: slope.map((a: number): number[] =>
              slope.map((b: number): number => 2 * weight * a * b),
            ),
          },
        ];
      },
    );
}

/**
 * `CostFromFunc::convex` without its full Hessian: central differences, the
 * second derivatives kept where they are positive (`calcGradAndDiagHess`).
 */
function prepareDiagonal(
  f: (x: readonly number[]) => number,
  variables: readonly number[],
): (x: readonly number[]) => readonly IHumanSequentialConvexObjective[] {
  const half: number = HUMAN_SEQUENTIAL_CONVEX_EPSILON / 2;
  return (x: readonly number[]): readonly IHumanSequentialConvexObjective[] => {
    const value: number = f(x);
    const moved: number[] = [...x];
    const gradient: number[] = [];
    const second: number[] = [];
    for (const i of variables) {
      moved[i] = x[i]! + half;
      const plus: number = f(moved);
      moved[i] = x[i]! - half;
      const minus: number = f(moved);
      moved[i] = x[i]!;
      gradient.push((plus - minus) / HUMAN_SEQUENTIAL_CONVEX_EPSILON);
      second.push(Math.max(0, (plus + minus - 2 * value) / (half * half)));
    }
    return [
      {
        value,
        index: variables,
        gradient,
        curvature: second.map((h: number, a: number): number[] =>
          second.map((_: number, b: number): number => (a === b ? h : 0)),
        ),
      },
    ];
  };
}

/**
 * `CostFromFunc::convex` with its full Hessian: forward differences of the
 * forward-difference gradient, symmetrised and kept on its positive
 * eigenvalues (`calcGradHess`).
 */
function prepareFull(
  f: (x: readonly number[]) => number,
  variables: readonly number[],
): (x: readonly number[]) => readonly IHumanSequentialConvexObjective[] {
  const gradientAt: ReturnType<typeof prepareHumanForwardRows> =
    prepareHumanForwardRows(
      (x: readonly number[]): readonly number[] => [f(x)],
      variables,
    );
  const hessianAt: ReturnType<typeof prepareHumanForwardRows> =
    prepareHumanForwardRows(
      (x: readonly number[]): readonly number[] => gradientAt(x)[0]!.slope,
      variables,
    );
  return (x: readonly number[]): readonly IHumanSequentialConvexObjective[] => {
    const { value, slope }: IHumanSequentialConvexRow = gradientAt(x)[0]!;
    const hessian: readonly IHumanSequentialConvexRow[] = hessianAt(x);
    return [
      {
        value,
        index: variables,
        gradient: slope,
        curvature: readHumanPositivePart(
          hessian.map((row: IHumanSequentialConvexRow, a: number): number[] =>
            row.slope.map(
              (v: number, b: number): number =>
                (v + hessian[b]!.slope[a]!) / 2,
            ),
          ),
        ),
      },
    ];
  };
}
