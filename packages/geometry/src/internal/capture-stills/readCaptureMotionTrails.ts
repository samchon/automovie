import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { isTrailChannels } from "./isTrailChannels";
import { isTrailSample } from "./isTrailSample";

/**
 * Admit only complete clocked numeric traces from a stored still row, of any
 * number of paths, sample times and channels. A row stored before trails had
 * channels has none of them and is refused.
 */
export function readCaptureMotionTrails(
  value: unknown,
  readTime: (value: unknown) => IAutoMovieInspectionDiagnostics.ITime | null,
): readonly IAutoMovieInspectionTrail[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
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
      !Array.isArray(trail.positions) ||
      trail.positions.length !== trail.times.length * 3 ||
      !trail.positions.every(
        (value: unknown): boolean => typeof value === "number",
      )
    )
      return null;
    const times: readonly unknown[] = trail.times;
    if (
      !Array.isArray(trail.samples) ||
      trail.samples.length !== times.length ||
      !isTrailChannels(trail.channels, times)
    )
      return null;
    let previous: number = 0;
    const samples: readonly IAutoMovieInspectionTrail.ISample[] | null =
      readCaptureValues(
        trail.samples,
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
            !isTrailSample(fields)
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
    return samples === trail.samples ? admitted : { ...admitted, samples };
  });
}
