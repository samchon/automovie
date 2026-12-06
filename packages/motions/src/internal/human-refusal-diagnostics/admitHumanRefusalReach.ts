import type { IAutoMovieMotionHumanRefusalRange } from "@automovie/interface";

import type { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** Report an unreachable length with the interval measured from the body. */
export function admitHumanRefusalReach(
  axis: string,
  value: number,
  maximum: number,
  minimum: number,
  Refusal: typeof AutoMovieMotionHumanRefusal,
): number {
  if (value >= minimum && value <= maximum) return value;
  const feasible: IAutoMovieMotionHumanRefusalRange = {
    kind: "range",
    minimum,
    maximum: maximum === Infinity ? null : maximum,
    unit: "m",
  };
  throw new Refusal({
    kind: "reach",
    axis,
    value,
    feasible,
    reason: `${axis} lies ${value} m away, outside what this body reaches`,
    fix: `place ${axis} at ${Refusal.describe(feasible)} from the body`,
  });
}
