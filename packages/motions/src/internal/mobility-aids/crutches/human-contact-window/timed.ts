import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { ITimed as IHumanContactWindowTimed } from "./ITimed";
import { runsOf as humanContactWindowRunsOf } from "./runsOf";

/**
 * A foot's bearing windows timed by its contact runs, and its contact labels,
 * the source's `curr_bone_contacts`: the detected runs a declared bearing
 * window keeps, so a foot the law holds in the air is never locked.
 */
export function timed(
  end: number,
  times: readonly number[],
  declared: readonly IAutoMovieMotionHumanContactWindow[],
  states: readonly boolean[],
): IHumanContactWindowTimed {
  const labels: boolean[] = new Array<boolean>(times.length).fill(false);
  if (declared.length === 0) return { windows: [], labels };
  const windowsInTime = declared.map((window) => ({
    window,
    start: window.start * end,
    end: window.end * end,
  }));
  const windows: IAutoMovieMotionHumanContactWindow[] = [];
  for (const run of humanContactWindowRunsOf(states)) {
    // A run's two ends are samples it holds. The window's end is out of it
    // but where it is the plan's own last instant.
    const held: { start: number; end: number } = {
      start: times[run.first]!,
      end: times[run.last]!,
    };
    const intent: IAutoMovieMotionHumanContactWindow | undefined =
      windowsInTime.find(
        (window): boolean =>
          window.start <= held.end &&
          (held.start < window.end || window.end === end),
      )?.window;
    if (intent === undefined) continue;
    labels.fill(true, run.first, run.last + 1);
    windows.push({ ...intent, start: held.start / end, end: held.end / end });
  }
  return { windows, labels };
}
