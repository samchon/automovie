import type {
  IAutoMovieCompilerFinding,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { preparePerformanceReader } from "./preparePerformanceReader";
import { rigsOf } from "./retainedRigs";
import { retainedMotion } from "./retainedMotion";

/** Restrict retained playback without consulting a newer declaration. */
export function selectWindow(
  reader: Reader,
  demand: Reader.IRequest,
  projectBones: boolean = false,
  projectShapes: boolean = false,
): IAutoMovieResult<Reader, IAutoMovieCompilerFinding, null> {
  const interval: Reader["interval"] = demand.interval ?? reader.interval;
  if (!(interval.start >= reader.interval.start && interval.end <= reader.interval.end && interval.start <= interval.end))
    return motionFailure("motion.window", "range", null, "a covered interval", "The reader does not cover this interval.");
  const ids: readonly string[] | undefined = demand.performers;
  for (const { subject, names } of demand.measures ?? []) {
    const measures = rigsOf(reader)?.get(subject)?.measures;
    if ((ids && !ids.includes(subject)) || names.some((name) => !measures?.has(name)))
      return motionFailure("motion.window", "reference", subject, "retained body dimensions",
        "The requested dimensions are unavailable on this reader.");
  }
  if (!ids && !demand.interval && !projectBones && !projectShapes) return { success: true, value: reader };
  const selected = new Set(ids);
  const limited: Reader = preparePerformanceReader({
    ...reader,
    actions: reader.actions.filter((row) => (!ids || ids.includes(row.performer)) &&
      row.interval.end >= interval.start && row.interval.start <= interval.end),
    footfalls: reader.footfalls.filter((event) => !ids || selected.has(event.performer)),
    events: reader.events.filter((event) => !ids || ids.includes(event.performer)),
  }, interval, (instant) => {
    const result: ReturnType<Reader["read"]> = reader.read(instant);
    if (!result.success || (!ids && !projectBones && !projectShapes)) return result;
    const actors = new Map(result.value.performers.map((row) => [row.id, row]));
    const missing = ids?.find((id) => !actors.has(id));
    if (missing !== undefined) return motionFailure("motion.window", "reference", missing,
      "an active performer", "The requested performer is absent at this instant.");
    return { success: true, value: {
      ...result.value,
      performers: (ids ?? [...actors.keys()]).map((id) => {
        const actor = actors.get(id)!;
        const keep = !projectBones || demand.keypoints?.includes(id);
        return structuredClone(keep ? actor : { ...actor, bones: null });
      }),
      shapes: projectShapes ? result.value.shapes.filter((row) => demand.shapes?.includes(row.entryId))
        : ids ? result.value.shapes.filter((row) => selected.has(row.entryId)) : result.value.shapes,
    } };
  }, reader, undefined, undefined, undefined, ids ? selected : undefined);
  if (retainedMotion in reader) Object.defineProperty(limited, retainedMotion, { value: reader[retainedMotion] });
  return { success: true, value: limited };
}
