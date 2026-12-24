import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMovieProductionFrameRate as Rate,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { recordingSchedule } from "../playback/recordingSchedule";

export function auditTimes(
  reader: Reader,
  rate: Rate,
  interval: Interval,
): number[] | null {
  if (
    !(reader.interval.start <= interval.start &&
    interval.end <= reader.interval.end)
  )
    return null;
  return recordingSchedule({
    interval, actions: reader.actions, events: reader.events, custody: reader.custody, contacts: reader.contacts,
  }, rate)?.filmSeconds ?? null;
}
