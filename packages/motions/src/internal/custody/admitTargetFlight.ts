import type { IAutoMovieMotionHumanCustody } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/** A target aim has a positive flight time. */
export function admitTargetFlight(
  aim: IAutoMovieMotionHumanCustody.IAim<string> | IAutoMovieMotionHumanCustody.IStrikeAim,
): void {
  if (aim.type !== "target" || aim.duration > 0) return;
  throw new AutoMovieMotionHumanRefusal({
    kind: "parameter",
    axis: "aim.seconds",
    value: aim.duration,
    feasible: {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "s",
      open: "minimum",
    },
    reason: "a launch needs a positive flight time to its target",
    fix: "give the time the prop takes to reach the target",
  });
}
