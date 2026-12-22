import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";

/** Find the spans over which an action or a gaze alternation leads a performer's gaze. */
export function findLedGaze(
  performer: string,
  actions: readonly Pick<IHumanAction, "row" | "parts">[],
  gazes: NonNullable<IPerformanceSnapshot["gazes"]>,
): readonly IAutoMovieMotionInterval[] {
  const spans: IAutoMovieMotionInterval[] = [];
  for (const { subject, dwells } of gazes)
    if (subject === performer) for (const { start, end } of dwells) spans.push({ start, end });
  for (const { row, parts } of actions) if (row.performer === performer) for (const part of parts) {
    if (part.type !== "lookAt" && part.type !== "lookTilt") continue;
    const second = (name: string): number | undefined =>
      row.instants.find((instant) => instant.name === name)?.filmSecond;
    const start: number = Math.max(row.interval.start, second(part.props.start) ?? row.interval.start);
    const end: number = Math.min(row.interval.end, second(part.props.end) ?? row.interval.end);
    if (start < end) spans.push({ start, end });
  }
  return spans;
}
