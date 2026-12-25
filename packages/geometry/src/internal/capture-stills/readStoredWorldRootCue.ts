import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";

/**
 * Decode a played cue: named, in a shot entry, with its bodies and any nonblank
 * kind, at a nonnegative shot time and a nonnegative film time.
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
    !Array.isArray(cue.bodies) ||
    !cue.bodies.every((body: unknown): body is string => typeof body === "string") ||
    typeof cue.kind !== "string" ||
    cue.kind.trim() === "" ||
    typeof cue.shotTime !== "number" ||
    cue.shotTime < 0 ||
    typeof cue.globalTime !== "number" ||
    cue.globalTime < 0
  )
    return null;
  return {
    id: cue.id,
    shot: cue.shot,
    entry: cue.entry,
    bodies: cue.bodies,
    kind: cue.kind,
    shotTime: cue.shotTime,
    globalTime: cue.globalTime,
  };
}
