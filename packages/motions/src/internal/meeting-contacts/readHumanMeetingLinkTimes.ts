import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import type { IHumanMeetingLinkedFollow } from "./IHumanMeetingLinkedFollow";

/** Collect the hold boundaries and the phase and gait keys inside them. */
export function readHumanMeetingLinkTimes(
  phases: readonly IAutoMovieMotionEvent[],
  beneath: readonly IAutoMovieMotionHumanPreparedPart[],
  follow: IHumanMeetingLinkedFollow | undefined,
  start: number,
  end: number,
): readonly number[] {
  const times: Set<number> = new Set([start, end]);
  function add(time: number): void {
    if (time > start && time < end) times.add(time);
  }
  for (const { time } of phases) add(time);
  for (const { events } of beneath)
    for (const { name, time } of events)
      if (/^(left|right)(ToeOff|HeelStrike)\d+$/.test(name)) add(time);
  if (follow !== undefined)
    for (const { time } of follow.part.events) {
      add(time - follow.delay);
      add(time);
    }
  return [...times].sort((a: number, b: number): number => a - b);
}
