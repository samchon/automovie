import type { IAutoMovieRetainedWorldRootComparison } from "@automovie/interface";

import type { ICaptureRecordFields } from "../capture-journal/ICaptureRecordFields";
import { readCaptureRecordFields } from "../capture-journal/readCaptureRecordFields";
import { isSha256Digest } from "./isSha256Digest";

/**
 * Decode a retained world root's source: a named role and entity, its root
 * path and the two digests it was hashed under.
 */
export function readStoredWorldRootSource(
  value: unknown,
): IAutoMovieRetainedWorldRootComparison.ISource | null {
  const source: ICaptureRecordFields | null = readCaptureRecordFields(value);
  if (
    source === null ||
    typeof source.role !== "string" ||
    source.role.trim() === "" ||
    typeof source.entity !== "string" ||
    source.entity.trim() === "" ||
    typeof source.rootPath !== "string" ||
    !isSha256Digest(source.worldFrameSha256) ||
    !isSha256Digest(source.manifestSha256)
  )
    return null;
  return {
    role: source.role,
    entity: source.entity,
    rootPath: source.rootPath,
    worldFrameSha256: source.worldFrameSha256,
    manifestSha256: source.manifestSha256,
  };
}
