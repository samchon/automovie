import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { changesDuring } from "./changesDuring";

/** Whether all that is stated and known of the force of a contact stays the same over an interval. */
export function keepsForces(
  { load, slides, passes }: AutoMovieKinematicsMassMovement.IContact,
  interval: IAutoMovieMotionInterval,
): boolean {
  const { start, end }: IAutoMovieMotionInterval = interval;
  return !load
    && (slides ?? []).every((slide) => slide.interval.start <= start && slide.interval.end >= end && !changesDuring(slide.against, interval))
    && (!passes ||
      [passes.along, passes.least, passes.most].every((curve) => !curve || !changesDuring(curve, interval)));
}
