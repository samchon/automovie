import type { AutoMovieHumanSide } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** A heel rise the seated rocker or its toe cannot realize. */
export function footLiftRefusal(
  side: AutoMovieHumanSide,
  lift: number,
  maximum?: number,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: "lift",
    value: lift,
    ...(maximum === undefined
      ? {}
      : { feasible: { kind: "range", minimum: 0, maximum, unit: "m" } }),
    reason: `the ${side} foot cannot raise its heel ${lift.toFixed(3)} m about the planted ball`,
    fix: "ask for a smaller positive heel rise with the foot planted flat",
  });
}
