import type { IAutoMovieMotionHumanPhasesSplit } from "@automovie/interface";

/**
 * The hold of a carried grip: the `duration` parameter after a `transition`
 * in and a `transition` out, refused when the two do not fit.
 */
export const CARRIED_HOLD: IAutoMovieMotionHumanPhasesSplit = {
  type: "split",
  of: { type: "parameter", name: "duration" },
  lead: { type: "part", of: { type: "parameter", name: "transition" }, share: 2 },
  exact: true,
  take: "rest",
};
