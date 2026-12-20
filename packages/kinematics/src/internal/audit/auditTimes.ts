import type {
  IAutoMovieMotionInterval as Interval,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieProductionFrameRate as Rate,
} from "@automovie/interface";

import { recordingSchedule } from "../playback/recordingSchedule";

export function auditTimes(reader: Reader, rate: Rate, interval: Interval): number[] | null {
  if (!(reader.interval.start <= interval.start && interval.end <= reader.interval.end)) return null;
  const schedule = recordingSchedule({
    interval, actions: reader.actions, events: reader.events, custody: reader.custody,
  }, rate);
  if (!schedule) return null;
  const times = new Set(schedule.filmSeconds);
  for (const row of reader.contacts)
    for (const t of [row.start, row.end]) if (interval.start <= t && t <= interval.end) times.add(t);
  return [...times].sort((a, b) => a - b);
}
