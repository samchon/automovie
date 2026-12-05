import type { IAutoMovieMotionClock } from "@automovie/interface";

import { prepareMotionClock } from "../floor-support/kneeling/prepareMotionClock";
import type { BowViolinDirection } from "./bow-violin-stroke/BowViolinDirection";
import type { IStroke as IBowViolinStrokeStroke } from "./bow-violin-stroke/IStroke";
import { from as bowViolinStrokeFrom } from "./bow-violin-stroke/from";

/*
 * Prepare a bow stroke's schedule on its clock: the hair on the sounding point
 * slides between 18% and 42% of the playable hair through `contact` to `lift`,
 * frog-to-tip for a down-bow and tip-to-frog for an up-bow (provisional), and
 * stands a clearance off the string before `ready`, lowers to it through
 * `contact` and rises back through `end`.
 * Parameter clock: The stroke's clock, with `approach`, `ready`, `contact` and
 * `lift` phases.
 * Parameter direction: The bow's direction; down when absent.
 * Parameter clearance: The height off the string before and after the stroke,
 * metres.
 * Returns: The share and the lift at seconds since the action's start.
 */
export function bowViolinStroke(
  clock: Pick<IAutoMovieMotionClock, "linear" | "ratio">,
  direction: BowViolinDirection | undefined,
  clearance: number,
): (t: number) => IBowViolinStrokeStroke {
  const from: number = bowViolinStrokeFrom(direction);
  const to: number = direction === "up" ? 0.18 : 0.42;
  const slide: number = to - from;
  const play: (t: number) => number = prepareMotionClock(
    clock,
    "contact",
    "lift",
  ).progress;
  const lower: (t: number) => number = prepareMotionClock(
    clock,
    "ready",
    "contact",
  ).progress;
  const raise: (t: number) => number = prepareMotionClock(
    clock,
    "lift",
    "end",
  ).progress;
  return (t: number): IBowViolinStrokeStroke => ({
    share: from + slide * play(t),
    lift: clearance * (1 - lower(t) + raise(t)),
  });
}
