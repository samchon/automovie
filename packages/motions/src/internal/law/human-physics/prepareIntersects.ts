import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { prepareWeightAt } from "./prepareWeightAt";

/**
 * Does any instant of an action-local interval, its start in and its end out,
 * or the one instant of a touch carry a positive requested weight?
 */
export function prepareIntersects(
  window: IAutoMovieMotionHumanBalance.Window,
): (start: number, end: number) => boolean {
  if (window === null) return (): boolean => false;
  const requested: IAutoMovieMotionHumanBalance.IInterval =
    window.phase ?? window;
  const weightAt: (t: number) => number = prepareWeightAt(window);
  return (start: number, end: number): boolean => {
    const shared: { start: number; end: number } = {
      start: Math.max(start, requested.start, window.start),
      end: Math.min(end, requested.end, window.end),
    };
    return (
      shared.start < shared.end ||
      (start === end && shared.start === shared.end && weightAt(start) > 0)
    );
  };
}
