import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanFloatBeside,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit the side and duration of a slide off a swimming horse.
 *
 * The transition must leave time afloat. A blocked side keeps the rider seated.
 */
export function humanFloatBesideAdmit(
  params: Pick<
    IAutoMovieMotionHumanFloatBeside,
    "duration" | "transition" | "side" | "blocked"
  >,
): IAutoMovieMotionEvent[] {
  const { duration, transition, side, blocked = [] } = params;
  if (transition <= 0 || transition >= duration)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transition",
      value: transition,
      feasible: null,
      reason: "a float needs a positive slide-off shorter than the action",
      fix: "Give a transition shorter than the total seconds.",
    });
  if (blocked.includes(side))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "side",
      value: side,
      feasible: null,
      reason: `the horse's ${side} side is blocked, and sliding off downstream puts the rider under the horse`,
      fix: "Clear the upstream side, or keep the rider seated through the swim.",
    });
  return [
    { name: "slideOff", time: 0 },
    { name: "afloat", time: transition },
  ];
}
