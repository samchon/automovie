import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieMotionImport } from "@automovie/interface";

/** Identify the bytes of one read, what the caller declared and what was found. */
export function recordMotionReading(
  format: IAutoMovieMotionImport.IReading["format"],
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IReading["options"] = null,
  resources: IAutoMovieMotionImport.IResource[] = [],
  findings: IAutoMovieMotionImport.IFinding[] = [],
): IAutoMovieMotionImport.IReading {
  return {
    format,
    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
    byteLength: bytes.byteLength,
    resources,
    options,
    findings,
  };
}
