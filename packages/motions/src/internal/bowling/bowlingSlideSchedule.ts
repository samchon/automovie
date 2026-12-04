import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBowlingSlide,
  IAutoMovieMotionHumanContactWindow,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { BOWLING_TERMINAL_SWING_SHARE } from "./BOWLING_TERMINAL_SWING_SHARE";
import type { IBowlingSlideSchedule } from "./IBowlingSlideSchedule";

/** Prepare the bowling slide's planted foot intervals and recovery cues. */
export function bowlingSlideSchedule(
  params: Pick<
    IAutoMovieMotionHumanBowlingSlide.IParams,
    "distance" | "duration" | "start" | "end" | "hand"
  >,
  leg: number,
): IBowlingSlideSchedule {
  const { distance, duration, start: from, end: to } = params;
  if (from <= 0 || to <= from || duration <= to)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "to",
      value: to,
      feasible: null,
      reason:
        "the final slide needs an ordered preparation, glide and recovery",
      fix: "give action-local times with 0 < from < to < seconds",
    });
  if (distance <= 0 || distance > 0.4 * leg)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "distance",
      value: distance,
      feasible: { kind: "range", minimum: 0, maximum: 0.4 * leg, unit: "m" },
      reason: "the final glide must fit one walking-length lower-body step",
      fix: "move the performer closer before the delivery or shorten the glide",
    });
  const lead: AutoMovieHumanSide = params.hand === "left" ? "right" : "left";
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const settle: number = (to + duration) / 2;
  function window(
    side: AutoMovieHumanSide,
    kind: "plant" | "bear",
    start: number,
    end: number,
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part: `${side}Foot`,
      kind,
      start: start / duration,
      end: end / duration,
      support: { kind: "ground" },
    };
  }
  return {
    lead,
    trail,
    settle,
    events: [
      { name: "slideStarted", time: from },
      { name: "slideStopped", time: to },
      { name: "recoveryPlant", time: settle },
    ],
    contacts: [
      window(lead, "plant", 0, from),
      window(trail, "plant", 0, from),
      window(lead, "bear", from, to),
      window(
        trail,
        "bear",
        from,
        to + (settle - to) * BOWLING_TERMINAL_SWING_SHARE,
      ),
      window(lead, "plant", to, duration),
      window(trail, "plant", settle, duration),
    ],
  };
}
