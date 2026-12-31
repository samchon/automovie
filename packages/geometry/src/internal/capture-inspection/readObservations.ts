import type { IAutoMovieInspectionDiagnostics } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { readCaptureValues } from "../capture-journal/readCaptureValues";
import { readCoverage } from "./readCoverage";
import { readEpisode } from "./readEpisode";

/**
 * Read ordered episodes and coverage before either consumer accesses them.
 */
export function readObservations(
  value: unknown,
): IAutoMovieInspectionDiagnostics.IObservations | null {
  const fields: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (fields === null) return null;
  const episodes: readonly IAutoMovieInspectionDiagnostics.IEpisode[] | null =
    readCaptureValues(fields.episodes, readEpisode);
  if (episodes === null) return null;
  const coverage: readonly IAutoMovieInspectionDiagnostics.ICoverageRange[] | null =
    readCaptureValues(fields.coverage, readCoverage);
  if (coverage === null) return null;
  return episodes === fields.episodes && coverage === fields.coverage
    ? (value as IAutoMovieInspectionDiagnostics.IObservations)
    : { ...fields, episodes, coverage };
}
