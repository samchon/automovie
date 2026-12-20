import type { IAutoMovieMotionInterval, IAutoMovieProductionReader } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import type { ISpan } from "../edit-clock/ISpan";
import { addTime } from "../edit-clock/addTime";
import { displayTime } from "../edit-clock/displayTime";
import { exactSeconds } from "../edit-clock/exactSeconds";
import { localTime } from "../edit-clock/localTime";
import { outputTime } from "../edit-clock/outputTime";
import { subtractTime } from "../edit-clock/subtractTime";
import { filmInterval } from "./filmInterval";

export function projectInterval(
  span: ISpan,
  terminal: boolean,
  interval: IAutoMovieMotionInterval,
): ReturnType<IAutoMovieProductionReader["project"]> {
  if (!(Number.isFinite(interval.start) && Number.isFinite(interval.end) && interval.start <= interval.end))
    return refuse("film.project", "clock", ["interval"], { ...interval }, "An ordered finite performance interval",
      "The requested interval has invalid endpoints.", "Use finite film seconds in increasing order.");

  const [first, last] = filmInterval(span);
  const source: IAutoMovieMotionInterval = {
    start: Math.max(first, interval.start),
    end: Math.min(last, interval.end),
  };
  if (source.start >= source.end) return { success: true, value: null };

  // Recover the four published boundaries before inverting the edit. Turning
  // their rounded film seconds back into ratios could shift the cut by a frame.
  function production(second: number): number {
    if (second === first) return span.entry.activeStart;
    if (second === last) return span.entry.activeEnd;
    if (second === displayTime(addTime(span.origin, span.offset))) return span.entry.start;
    if (second === displayTime(addTime(span.origin, localTime(span, span.end)))) return span.entry.end;
    return displayTime(outputTime(span, subtractTime(exactSeconds(second), span.origin)));
  }
  const start: number = production(source.start);
  const end: number = production(source.end);
  if (!(start < end))
    return refuse("film.project", "clock", ["interval"], source, "Distinct production endpoints",
      "This visible interval collapses on the production clock.", "Choose a longer interval or slower playback.");
  return { success: true, value: { start, end, source, endInclusive: terminal && source.end === last } };
}
