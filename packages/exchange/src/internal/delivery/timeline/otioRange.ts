import type { IOtioRange } from "./IOtioRange";
import { otioTime } from "./otioTime";

/** Write a `TimeRange.1`. */
export function otioRange(range: IOtioRange): object {
  return {
    OTIO_SCHEMA: "TimeRange.1",
    duration: otioTime(range.duration, range.durationRate),
    start_time: otioTime(range.start, range.startRate),
  };
}
