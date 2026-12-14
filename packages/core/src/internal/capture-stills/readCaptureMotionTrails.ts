import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { MAXIMUM_TRAIL_PATHS } from "./MAXIMUM_TRAIL_PATHS";
import { MAXIMUM_TRAIL_SEGMENTS } from "./MAXIMUM_TRAIL_SEGMENTS";
import { MAXIMUM_TRAIL_TIMES } from "./MAXIMUM_TRAIL_TIMES";
import { isTrailMotionSample } from "./isTrailMotionSample";
import { isTrailRoute } from "./isTrailRoute";

/**
 * Admit only complete source-backed numeric traces from a stored still row:
 * at most 1,201 sample times across 64 selected paths.
 */
export function readCaptureMotionTrails(
  value: unknown,
  readTime: (value: unknown) => IAutoMovieInspectionDiagnostics.ITime | null,
): readonly IAutoMovieInspectionTrail[] | null {
  if (
    !Array.isArray(value) ||
    value.length === 0 ||
    value.length > MAXIMUM_TRAIL_SEGMENTS
  )
    return null;
  const pathCounts: Map<string, number> = new Map();
  return readCaptureValues(value, function readTrail(
    item: unknown,
  ): IAutoMovieInspectionTrail | null {
    const trail: ICaptureRecordFields | null = readCaptureRecordFields(item);
    if (
      trail === null ||
      typeof trail.path !== "string" ||
      typeof trail.stationary !== "boolean" ||
      !Array.isArray(trail.times) ||
      trail.times.length === 0 ||
      trail.times.length > MAXIMUM_TRAIL_TIMES ||
      !Array.isArray(trail.positions) ||
      trail.positions.length !== trail.times.length * 3 ||
      !trail.positions.every(
        (value: unknown): boolean => typeof value === "number",
      )
    )
      return null;
    const count: number =
      (pathCounts.get(trail.path) ?? 0) + trail.times.length;
    if (count > MAXIMUM_TRAIL_TIMES) return null;
    pathCounts.set(trail.path, count);
    if (pathCounts.size > MAXIMUM_TRAIL_PATHS) return null;

    const motion: ICaptureRecordFields | null = readCaptureRecordFields(
      trail.motion,
    );
    if (
      motion === null ||
      !Array.isArray(motion.samples) ||
      motion.samples.length !== trail.times.length ||
      (motion.route !== undefined && !isTrailRoute(motion.route))
    )
      return null;
    const times: readonly unknown[] = trail.times;
    const routed: boolean = motion.route !== undefined;
    let previous: number = 0;
    const samples: readonly IAutoMovieInspectionTrail.ISample[] | null =
      readCaptureValues(
        motion.samples,
        function readSample(
          value: unknown,
          index: number,
        ): IAutoMovieInspectionTrail.ISample | null {
          const time: unknown = times[index];
          const fields: ICaptureRecordFields | null =
            readCaptureRecordFields(value);
          if (
            typeof time !== "number" ||
            time < previous ||
            fields === null ||
            !isTrailMotionSample(fields, routed)
          )
            return null;
          const clock: IAutoMovieInspectionDiagnostics.ITime | null =
            readTime(fields.time);
          if (clock === null || clock.filmTime !== time) return null;
          previous = time;
          const sample: IAutoMovieInspectionTrail.ISample =
            value as IAutoMovieInspectionTrail.ISample;
          return clock === fields.time ? sample : { ...sample, time: clock };
        },
      );
    if (samples === null) return null;
    const admitted: IAutoMovieInspectionTrail =
      item as IAutoMovieInspectionTrail;
    return samples === motion.samples
      ? admitted
      : { ...admitted, motion: { ...admitted.motion, samples } };
  });
}
