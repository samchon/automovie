import { AutoMovieCoreDefaultHumanoidRom } from "@automovie/core";
import type {
  IAutoMovieFlexedCeiling,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanQuadraticProgram,
} from "@automovie/interface";

import { humanFitVariablesReach } from "./humanFitVariablesReach";
import { humanFitVariablesUnit } from "./humanFitVariablesUnit";
import { range } from "./prepare-human-fit-variables-bounds/range";

/**
 * Each variable's rows for one step, in solved units: within its range and
 * the trust region. An axis the table locks, or one set outside its range
 * (which the resolver clamps), does not move. Abduction and twist ceilings
 * rise linearly with the same bone's current flexion when the ROM table
 * declares `abductionFlexed` or `twistFlexed` (matching `prepareFlexedCeiling`).
 * Parameter variables: The variables.
 * Parameter share: The share of its own range a variable keeps to; the whole
 * range when absent.
 * Returns: The reader of one row per variable, from the values the step starts
 * from and the trust region's share of its widest.
 */
export function prepareHumanFitVariablesBounds(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  share?: (variable: IAutoMovieMotionHumanJacobian.IVariable) => number,
): (
  x: Float64Array,
  radius: number,
) => IAutoMovieMotionHumanQuadraticProgram.IRow[] {
  const flexionOf: Map<string, number> = new Map();
  for (let i: number = 0; i < variables.length; ++i) {
    const v: IAutoMovieMotionHumanJacobian.IVariable = variables[i]!;
    if (v.kind === "angle" && v.axis === 0) flexionOf.set(v.bone, i);
  }
  const bounds = variables.map(
    (v: IAutoMovieMotionHumanJacobian.IVariable, i: number) => {
      const joint =
        v.kind === "angle" ? AutoMovieCoreDefaultHumanoidRom[v.bone] : undefined;
      const flexed: IAutoMovieFlexedCeiling | null =
        v.kind !== "angle" || joint === undefined
          ? null
          : v.axis === 1
            ? (joint.abductionFlexed ?? null)
            : v.axis === 2
              ? (joint.twistFlexed ?? null)
              : null;
      const flexionIndex: number =
        flexed !== null && v.kind === "angle" ? (flexionOf.get(v.bone) ?? -1) : -1;
      const span: ReturnType<typeof range> = range(v);
      const part: number = share?.(v) ?? 1;
      return {
        key: `bound:${i}`,
        span:
          span === null || part === 1
            ? span
            : { min: span.min * part, max: span.max * part },
        flexed:
          flexed === null || part === 1
            ? flexed
            : { ...flexed, max: flexed.max * part },
        flexionIndex,
        reach: humanFitVariablesReach(v),
        unit: humanFitVariablesUnit(v),
      };
    },
  );
  return (
    x: Float64Array,
    radius: number,
  ): IAutoMovieMotionHumanQuadraticProgram.IRow[] =>
    bounds.map(
      (
        { key, span, flexed, flexionIndex, reach, unit },
        i: number,
      ): IAutoMovieMotionHumanQuadraticProgram.IRow => {
        const step: number = reach * radius;
        const max: number =
          span === null
            ? 0
            : flexed === null || flexionIndex < 0
              ? span.max
              : span.max +
                (flexed.max - span.max) *
                  Math.min(1, Math.max(0, x[flexionIndex]! / flexed.flexion));
        const lo: number =
          span === null ? 0 : Math.max(-step, span.min - x[i]!);
        const hi: number = span === null ? 0 : Math.min(step, max - x[i]!);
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
