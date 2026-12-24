import type { IOtioRange } from "./IOtioRange";
import { otioSchema } from "./otioSchema";
import { otioTime } from "./otioTime";

/** Write a range of time. */
export function otioRange(range: IOtioRange): object {
  return {
    OTIO_SCHEMA: otioSchema("TimeRange"),
    duration: otioTime(range.duration, range.durationRate),
    start_time: otioTime(range.start, range.startRate),
  };
}
