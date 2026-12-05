import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IGroundWindow } from "./IGroundWindow";

/**
 * Prepare a foot's floor windows on the action clock, each holding its start
 * and not its end; a window that reaches the action's end holds the last
 * instant, which the reader reaches by its clamp. Once starts are ordered, a
 * window whose end does not advance is covered by an earlier one.
 */
export function prepareGroundWindows(
  windows: readonly IAutoMovieMotionHumanContactWindow[],
  duration: number,
): (t: number) => boolean {
  const ordered: IGroundWindow[] = windows
    .map(
      (window: IAutoMovieMotionHumanContactWindow): IGroundWindow => ({
        start: window.start * duration,
        end: window.end * duration >= duration ? Infinity : window.end * duration,
      }),
    )
    .filter((window: IGroundWindow): boolean => window.start < window.end)
    .sort((a: IGroundWindow, b: IGroundWindow): number => a.start - b.start);
  const reaching: IGroundWindow[] = [];
  for (const window of ordered) {
    const last: IGroundWindow | undefined = reaching[reaching.length - 1];
    if (last === undefined || window.end > last.end) reaching.push(window);
  }
  if (reaching.length <= 1) {
    const only: IGroundWindow | undefined = reaching[0];
    return (t: number): boolean =>
      only !== undefined && t >= only.start && t < only.end;
  }
  function endAt(index: number): number {
    return reaching[index]!.end;
  }
  const firstAfter: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(reaching.length, endAt);
  return (t: number): boolean => {
    const window: IGroundWindow | undefined = reaching[firstAfter(t)];
    return window !== undefined && t >= window.start;
  };
}
