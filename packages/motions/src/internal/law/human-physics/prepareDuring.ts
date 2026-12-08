import type { IAutoMovieMotionHumanBalance } from "@automovie/interface";

import { prepareIntersects } from "./prepareIntersects";

/**
 * Limit the requested correction to a support phase while preserving the
 * author's easing origins.
 */
export function prepareDuring(
  window: IAutoMovieMotionHumanBalance.Window,
): (start: number, end: number) => IAutoMovieMotionHumanBalance.Window {
  if (window === null) return (): null => null;
  const requested: IAutoMovieMotionHumanBalance.IInterval =
    window.phase ?? window;
  const intersects: (start: number, end: number) => boolean =
    prepareIntersects(window);
  return (
    start: number,
    end: number,
  ): IAutoMovieMotionHumanBalance.Window => {
    if (!intersects(start, end)) return null;
    const phase: IAutoMovieMotionHumanBalance.IInterval = {
      start: Math.max(requested.start, start),
      end: Math.min(requested.end, end),
    };
    return phase.start === window.start && phase.end === window.end
      ? window
      : { ...window, phase };
  };
}
