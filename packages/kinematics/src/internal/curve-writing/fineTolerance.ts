import type { IAutoMovieTolerance } from "@automovie/interface";

/**
 * The error of a curve that stands for a place that others are judged by.
 *
 * The error of a cubic falls with the fourth power of its time. So a sixteenth of the tolerance
 * costs twice the knots, and what is left cannot make a place that is met look missed.
 */
export function fineTolerance(
  { distance, angle, time }: IAutoMovieTolerance,
): IAutoMovieTolerance {
  return { distance: distance / 16, angle: angle / 16, time };
}
