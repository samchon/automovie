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
  const order = new Map(sample.value.performers.map((row, index) => [row.id, index]));
  const selected = new Set(ids);
  const missing: string | undefined = ids?.find((id) => !order.has(id));
  if (missing !== undefined) return motionFailure("motion.window", "reference", missing,
    "a retained performer", "The requested performer is not in this reader.");
  const limited: Reader = preparePerformanceReader({
    ...reader,
    actions: reader.actions.filter((row) => (!ids || ids.includes(row.performer)) &&
      row.interval.end >= interval.start && row.interval.start <= interval.end),
    footfalls: reader.footfalls.filter((event) => !ids || selected.has(event.performer)),
    events: reader.events.filter((event) => !ids || ids.includes(event.performer)),
  }, interval, (instant) => {
    const result: ReturnType<Reader["read"]> = reader.read(instant);
    if (!result.success || !ids) return result;
    return { success: true, value: {
      ...result.value,
      performers: ids.map((id) => structuredClone(result.value.performers[order.get(id)!]!)),
      shapes: result.value.shapes.filter((row) => selected.has(row.entryId)),
    } };
  }, reader);
  if (retainedMotion in reader) Object.defineProperty(limited, retainedMotion, { value: reader[retainedMotion] });
  return { success: true, value: limited };
}
