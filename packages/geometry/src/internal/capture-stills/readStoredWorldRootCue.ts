import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { WORLD_ROOT_CUE_KINDS } from "./WORLD_ROOT_CUE_KINDS";
import { WORLD_ROOT_CUE_SOURCES } from "./WORLD_ROOT_CUE_SOURCES";

/**
 * Decode a played cue: named, in a shot entry, of a known kind and source, at a
 * nonnegative shot time equal to its stated time and a nonnegative film time.
 */
export function readStoredWorldRootCue(
  value: unknown,
): IAutoMovieRetainedWorldRootComparison.ICue | null {
  const cue: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (
    cue === null ||
    typeof cue.id !== "string" ||
    cue.id.trim() === "" ||
    typeof cue.shot !== "string" ||
    cue.shot.trim() === "" ||
    typeof cue.entry !== "number" ||
    !Number.isSafeInteger(cue.entry) ||
    cue.entry < 0 ||
    (cue.actor !== null && typeof cue.actor !== "string") ||
    typeof cue.kind !== "string" ||
    !WORLD_ROOT_CUE_KINDS.has(cue.kind) ||
    typeof cue.source !== "string" ||
    !WORLD_ROOT_CUE_SOURCES.has(cue.source) ||
    typeof cue.shotTime !== "number" ||
    cue.shotTime < 0 ||
    cue.time !== cue.shotTime ||
    typeof cue.globalTime !== "number" ||
    cue.globalTime < 0
  )
    return null;
  return {
    id: cue.id,
    shot: cue.shot,
    entry: cue.entry,
    actor: cue.actor,
    kind: cue.kind as IAutoMovieRetainedWorldRootComparison.ICue["kind"],
    source: cue.source as IAutoMovieRetainedWorldRootComparison.ICue["source"],
    shotTime: cue.shotTime,
    globalTime: cue.globalTime,
  };
}
