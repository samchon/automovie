import type {
  IAutoMovieExportClips,
  IAutoMovieExportError,
  IAutoMovieExportRequest,
  IAutoMovieExportSelection,
} from "@automovie/interface";

import { exportError } from "./exportError";
import { indexExportRecords } from "./indexExportRecords";

/** Inspect every request-only operand before the first provider operation. */
export function checkExportRequest(
  request: IAutoMovieExportRequest,
  errors: IAutoMovieExportError[],
): void {
  for (const limit of ["captureBytes", "outputBytes", "samples"] as const) {
    const value: number = request.limits[limit];
    if (!Number.isSafeInteger(value) || value <= 0)
      errors.push(exportError("capacity", "limits." + limit, value,
        "A positive safe integer", "This limit cannot bound capture or delivery.",
        "Specify a positive integral limit."));
  }
  identity(request.revision, "revision");
  identity(request.target.recipient, "target.recipient");
  const penumbra: number | undefined = request.target.spotPenumbra;
  if (penumbra !== undefined) {
    const validPenumbra: boolean = penumbra > 0 && penumbra <= 1;
    if (!validPenumbra)
      errors.push(exportError("policy", "target.spotPenumbra", penumbra,
        "A positive transition fraction at most one", "The transition does not fit the cone.",
        "Specify a fraction of the outer cone angle."));
  }

  if (request.type === "production") {
    identity(request.production, "production");
    const evaluation: typeof request.evaluation = request.evaluation;
    const start: number = evaluation.type === "frame"
      ? evaluation.frame
      : evaluation.start;
    const end: number = evaluation.type === "frame"
      ? start + 1
      : evaluation.end;
    if (
      !Number.isSafeInteger(start) ||
      !Number.isSafeInteger(end) ||
      start < 0 ||
      start >= end
    )
      interval("evaluation", start);
    return;
  }
  if (request.type === "model") identity(request.model, "model");
  else identity(request.scene, "scene");
  if (request.type === "selection") {
    if (request.placements.length === 0) empty("placements");
    indexExportRecords(
      request.placements,
      (item: IAutoMovieExportSelection.IPlacement): string => item.id,
      "placements",
      errors,
    );
    for (const [index, placement] of request.placements.entries()) {
      if (placement.parts === null) continue;
      const path: string = `placements[${index}].parts`;
      if (placement.parts.length === 0) empty(path);
      else indexExportRecords(placement.parts, (id: string): string => id, path, errors);
    }
  }
  const evaluation: typeof request.evaluation = request.evaluation;
  if (evaluation.type === "snapshot") {
    identity(evaluation.clip, "evaluation.clip");
    const validSeconds: boolean =
      evaluation.seconds >= 0 && evaluation.seconds < Infinity;
    if (!validSeconds)
      interval("evaluation.seconds", evaluation.seconds);
  } else if (evaluation.type === "clips") {
    if (evaluation.clips.length === 0) interval("evaluation.clips", 0);
    indexExportRecords(
      evaluation.clips,
      (clip: IAutoMovieExportClips.IClip): string => clip.name ?? clip.id,
      "evaluation.clips",
      errors,
    );
    for (const [index, clip] of evaluation.clips.entries()) {
      const path: string = `evaluation.clips[${index}]`;
      if (clip.name !== undefined) identity(clip.id, path + ".id");
      const validSpan: boolean =
        clip.start >= 0 && clip.start < clip.end && clip.end < Infinity;
      if (!validSpan)
        interval(path, clip.id);
    }
  }

  function identity(value: string, path: string): void {
    if (value.length === 0)
      errors.push(exportError("identity", path, value, "A nonempty identifier",
        "The request has no identity at this address.", "Name the requested record."));
  }

  function empty(path: string): void {
    errors.push(
      exportError(
        "binding",
        path,
        "",
        "A nonempty selection",
        "No subject was selected.",
        "Choose one or more records.",
      ),
    );
  }

  function interval(path: string, value: string | number): void {
    errors.push(
      exportError(
        "interval",
        path,
        value,
        "A valid instant or positive span",
        "The evaluation is empty or unrepresentable.",
        "Use nonnegative finite times or nonnegative integer frame indices.",
      ),
    );
  }
}
