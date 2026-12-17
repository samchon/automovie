import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IHumanSequentialConvexConstraint } from "./IHumanSequentialConvexConstraint";
import type { IHumanSequentialConvexCost } from "./IHumanSequentialConvexCost";
import type { IHumanSequentialConvexFunctions } from "./IHumanSequentialConvexFunctions";
import type { IHumanSequentialConvexObjective } from "./IHumanSequentialConvexObjective";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";
import { prepareHumanConvexCost } from "./prepareHumanConvexCost";
import { prepareHumanConvexModel } from "./prepareHumanConvexModel";
import { prepareHumanForwardRows } from "./prepareHumanForwardRows";

/**
 * State costs, constraints and bounds over a vector as a problem of
 * `prepareHumanSequentialConvexMinimise`, after sco's `OptProb`
 * (tesseract-robotics/trajopt 23335de0, `trajopt_sco/src/modeling.cpp`).
 *
 * A rise of the merit coefficients keeps the iterate, and its model is then
 * priced again instead of being linearised again.
 *
 * @param functions The costs, the constraints and the bounds.
 * @returns The problem.
 */
export function createHumanSequentialConvexProblem(
  functions: IHumanSequentialConvexFunctions,
): IAutoMovieMotionHumanSequentialConvex.IProblem<
  readonly number[],
  IAutoMovieMotionHumanSequentialConvex.IEvaluation
> {
  const { low, high }: IHumanSequentialConvexFunctions = functions;
  const all: readonly number[] = low.map((_: number, i: number): number => i);
  const costs: ReturnType<typeof prepareHumanConvexCost>[] =
    functions.costs.map(
      (cost: IHumanSequentialConvexCost): ReturnType<
        typeof prepareHumanConvexCost
      > => prepareHumanConvexCost(cost, all),
    );
  const rows: ReturnType<typeof prepareHumanForwardRows>[] =
    functions.constraints.map(
      ({
        g,
        variables,
        linearise,
      }: IHumanSequentialConvexConstraint): ReturnType<
        typeof prepareHumanForwardRows
      > => linearise ?? prepareHumanForwardRows(g, variables ?? all),
    );
  let latest:
    | { x: readonly number[]; model: ReturnType<typeof prepareHumanConvexModel> }
    | undefined;
  return {
    closest: (x: readonly number[]): readonly number[] =>
      x.map((v: number, i: number): number => {
        const inset: number = Math.min(FEASIBLE_INSET, (high[i]! - low[i]!) / 2);
        return Math.min(Math.max(v, low[i]! + inset), high[i]! - inset);
      }),
    evaluate: (
      x: readonly number[],
    ): IAutoMovieMotionHumanSequentialConvex.IEvaluation => ({
      objective: functions.costs.reduce(
        (sum: number, cost: IHumanSequentialConvexCost): number =>
          sum + readCost(cost, x),
        0,
      ),
      violations: functions.constraints.map(
        ({ g, equality }: IHumanSequentialConvexConstraint): number =>
          g(x).reduce(
            (sum: number, v: number): number =>
              sum + (equality ? Math.abs(v) : Math.max(0, v)),
            0,
          ),
      ),
    }),
    convexify: (
      x: readonly number[],
      _: IAutoMovieMotionHumanSequentialConvex.IEvaluation,
      coefficients: readonly number[],
    ): IAutoMovieMotionHumanSequentialConvex.IModel<readonly number[]> => {
      if (latest?.x !== x)
        latest = {
          x,
          model: prepareHumanConvexModel({
            x,
            low,
            high,
            costs: costs.flatMap(
              (convex): readonly IHumanSequentialConvexObjective[] =>
                convex(x),
            ),
            constraints: rows.map(
              (
                linearise,
                i: number,
              ): {
                equality: boolean;
                rows: readonly IHumanSequentialConvexRow[];
              } => ({
                equality: functions.constraints[i]!.equality,
                rows: linearise(x),
              }),
            ),
          }),
        };
      return latest.model(coefficients);
    },
  };
}

/** `CostFromFunc::value` and `CostFromErrFunc::value`. */
function readCost(
  cost: IHumanSequentialConvexCost,
  x: readonly number[],
): number {
  return cost.type === "function"
    ? cost.f(x)
    : cost
        .g(x)
        .reduce(
          (sum: number, error: number, k: number): number =>
            sum + (cost.weights?.[k] ?? 1) * error * error,
          0,
        );
}

/**
 * How far inside its bounds a start is placed, the default `delta` of
 * `OptProb::getClosestFeasiblePoint` (`trajopt_sco/modeling.hpp`).
 */
const FEASIBLE_INSET: number = 1e-3;
