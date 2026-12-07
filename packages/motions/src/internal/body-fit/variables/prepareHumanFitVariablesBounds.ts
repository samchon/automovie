import type {
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import { humanFitVariablesReach } from "./humanFitVariablesReach";
import { humanFitVariablesUnit } from "./humanFitVariablesUnit";
import { range } from "./prepare-human-fit-variables-bounds/range";

/**
 * Each variable's rows for one step, in solved units: within its range and
 * the trust region. An axis the table locks, or one set outside its range
 * (which the resolver clamps), does not move.
 * Parameter variables: The variables.
 * Returns: The reader of one row per variable, from the values the step starts
 * from and the trust region's share of its widest.
 */
export function prepareHumanFitVariablesBounds(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
): (
  x: Float64Array,
  radius: number,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  const bounds = variables.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number) => ({
      key: `bound:${i}`,
      span: range(v),
      reach: humanFitVariablesReach(v),
      unit: humanFitVariablesUnit(v),
    }),
  );
  return (
    x: Float64Array,
    radius: number,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] =>
    bounds.map(
      (
        { key, span, reach, unit },
        i: number,
      ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
        const step: number = reach * radius;
        const lo: number =
          span === null ? 0 : Math.max(-step, span.min - x[i]!);
        const hi: number = span === null ? 0 : Math.min(step, span.max - x[i]!);
        return {
          key,
          index: [i],
          coef: [1],
          l: lo <= hi ? lo / unit : 0,
          u: lo <= hi ? hi / unit : 0,
        };
      },
    );
}
