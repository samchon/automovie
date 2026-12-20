import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { retainedMotion } from "./retainedMotion";

/** Restrict retained playback without consulting a newer declaration. */
export function selectWindow(
  reader: Reader,
  demand: Reader.IRequest,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const interval: Reader["interval"] = demand.interval ?? reader.interval;
  if (!(interval.start >= reader.interval.start && interval.end <= reader.interval.end && interval.start <= interval.end))
    return motionFailure("motion.window", "range", null, "a covered interval", "The reader does not cover this interval.");
  const ids: readonly string[] | undefined = demand.performers;
  if (!ids && !demand.interval) return { success: true, value: reader };
  const sample: ReturnType<Reader["read"]> = reader.read({ filmSecond: interval.start });
  if (!sample.success) return sample;
  const missing: string | undefined = ids?.find((id) => !sample.value.performers.some((row) => row.id === id));
  if (missing !== undefined) return motionFailure("motion.window", "reference", missing,
    "a retained performer", "The requested performer is not in this reader.");
  const limited: Reader = preparePerformanceReader({
    ...reader,
    actions: reader.actions.filter((row) => (!ids || ids.includes(row.performer)) &&
      row.interval.end >= interval.start && row.interval.start <= interval.end),
    events: reader.events.filter((event) => !ids || ids.includes(event.performer)),
  }, interval, (instant) => {
    const result: ReturnType<Reader["read"]> = reader.read(instant);
    if (!result.success || !ids) return result;
    return { success: true, value: {
      ...result.value,
      performers: result.value.performers.filter((row) => ids.includes(row.id)),
      shapes: result.value.shapes.filter((row) => ids.includes(row.entryId)),
    } };
  }, reader);
  if (retainedMotion in reader) Object.defineProperty(limited, retainedMotion, { value: reader[retainedMotion] });
  return { success: true, value: limited };
}
