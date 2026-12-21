import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportRequest,
  IAutoMovieExportSource,
  IAutoMovieProductionFrameRate,
} from "@automovie/interface";

import type { IExportCatalog } from "./IExportCatalog";
import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/** Check exact frame coverage or named second-domain evaluations. */
export function checkExportClock(
  request: IAutoMovieExportRequest,
  generation: IAutoMovieExportSource.IGeneration,
  errors: IAutoMovieExportError[],
  catalog: IExportCatalog,
): IAutoMovieExportSource.IProduction | null {
  const production: IAutoMovieExportSource.IProduction | null = generation.production;
  const { clips } = catalog;
  const frameRate: IAutoMovieProductionFrameRate | null = production === null
    ? null
    : catalog.compiler().film.clock.rate([
        production.frameRate.numerator,
        production.frameRate.denominator,
      ]).value;
  const clock: IAutoMovieExportSource.IProduction | null = production !== null && frameRate !== null
    ? { ...production, frameRate }
    : production;
  if (request.type === "production") {
    if (production === null || request.production !== production.id) {
      errors.push(
        exportError(
          "binding",
          "production",
          request.production,
          "The requested production",
          "The captured clock belongs to another subject.",
          "Bind the requested production before capture.",
        ),
      );
      return clock;
    }
    const evaluation: typeof request.evaluation = request.evaluation;
    const start: number = evaluation.type === "frame"
      ? evaluation.frame
      : evaluation.start;
    const end: number = evaluation.type === "frame"
      ? start + 1
      : evaluation.end;
    if (frameRate === null || !Number.isSafeInteger(production.frames) || production.frames <= 0
      || end > production.frames) {
      errors.push(
        exportError(
          "interval",
          "evaluation",
          start,
          "A nonempty interval on the exact output clock",
          "The frame range or its rational rate is invalid.",
          "Use integral frames inside the production and a positive rational rate.",
        ),
      );
      return clock;
    }
    let next: number = start;
    for (const segment of production.segments) {
      if (
        segment.start !== next ||
        !Number.isSafeInteger(segment.end) ||
        segment.end <= next
      ) {
        errors.push(
          exportError(
            "interval",
            "production.segments",
            segment.start,
            "Contiguous segments in output order",
            "A segment leaves a gap or overlaps another.",
            "Clip staged segments to the requested output interval.",
          ),
        );
        return clock;
      }
      next = segment.end;
    }
    if (next !== end)
      errors.push(exportError("interval", "production.segments", next,
        "Coverage through the exclusive end", "The staged coverage ends at another frame.",
        "Cover the entire requested interval exactly once."));
    return clock;
  }
  if (production !== null)
    errors.push(exportError("binding", "production", production.id,
      "A subject-local clock", "A production clock cannot bind a local evaluation.",
      "Supply subject-local evaluations."));
  const evaluation: typeof request.evaluation = request.evaluation;
  if (evaluation.type === "rest") return clock;
  indexExportRecords(
    generation.clips,
    (clip: IAutoMovieExportSource.IClip): string => clip.id,
    "source.clips",
    errors,
    clips,
  );
  const ranges: readonly IAutoMovieExportClips.IClip[] = evaluation.type === "snapshot"
    ? [
        {
          id: evaluation.clip,
          start: evaluation.seconds,
          end: evaluation.seconds,
        },
      ]
    : evaluation.clips;
  for (const { id, end } of ranges) {
    const clip: IAutoMovieExportSource.IClip | undefined = clips.get(id);
    if (clip === undefined)
      errors.push(exportError("binding", "evaluation", id, "A bound evaluation",
        "No unique evaluation has this ID.", "Bind the clip to this subject."));
    else {
      const validDuration: boolean =
        clip.duration >= 0 && clip.duration < Infinity && end <= clip.duration;
      if (!validDuration)
        errors.push(exportError("interval", "evaluation", id, "An interval inside the clip",
          "The requested samples do not form a valid span.", "Choose times within the clip duration."));
    }
  }
  return clock;
}
