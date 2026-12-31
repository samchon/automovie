import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingUnit,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import { assumeError } from "./assumeError";
import { measureUnit } from "./measureUnit";

/** Test the bounds of a measure and whether its error is stated where nothing else gives one. */
export function checkBounds(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { least, most }: { readonly least?: unknown; readonly most?: unknown },
  holder: Readonly<Record<string, unknown>>,
): void {
  const { report } = reading;
  const around: AutoMovieGeometryRigReadingOperations.ReadingPath = segments.slice(0, -1);
  if (least === undefined && most === undefined)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing", segments, expected: "A least or a greatest value", reason: "Neither bound is stated, so every value is within them.", fix: "State one of both.",
    });
  if (typeof least === "number" && typeof most === "number")
    AutoMovieGeometryRigReadingOperations.checkRange(report, segments, { least, most });
  const unit: AutoMovieStagingUnit | null = measureUnit(
    reading,
    holder["measure"] as IAutoMovieStagingMeasure,
  );
  if (unit === null)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported", segments: [...around, "measure"], expected: "A measure in metres or degrees below at most two rates",
      reason: "This measure has no rate.", fix: "Ask for the measure itself.",
    });
  else if (unit !== "m" && unit !== "deg" && holder["tolerance"] === undefined)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      warning: true, kind: "missing", segments: [...around, "tolerance"], expected: `The error that still counts as within, in ${unit}`,
      reason: `The staging states errors of lengths and angles alone, and this measure is in ${unit}. A hundredth of the bound is assumed.`, fix: "State the tolerance beside the bounds.",
      remedy: { at: [...around, "tolerance"], to: assumeError([least, most], reading.staging.tolerance.distance) },
    });
}
