import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { Instant } from "./Instant";

/**
 * The couple's window on the carry's phases: held from `held` to `setDown`,
 * lifted from the start when the lift has length, set down to the end when
 * the set-down has.
 */
export function window(
  phases: IAutoMovieMotionHumanPhases<Instant>,
): Pick<
  IAutoMovieMotionHumanBearing.ICouple<Instant>,
  "phases" | "start" | "end" | "reach" | "back"
> {
  return {
    phases,
    start: "held",
    end: "setDown",
    ...(phases.time("held") > phases.time("start") ? { reach: "start" } : {}),
    ...(phases.time("end") > phases.time("setDown") ? { back: "end" } : {}),
  };
}
