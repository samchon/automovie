import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieMotionImport } from "@automovie/interface";

/**
 * Identify the bytes of one read and what the caller declared of them.
 *
 * @todo Waits for `IAutoMovieMotionImport.IReading` in the interface to drop
 *   `version`, which no key uses. A receipt digests what was read instead.
 */
export function recordMotionReading(
  format: IAutoMovieMotionImport.IReading["format"],
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IReading["options"] = null,
  resources: IAutoMovieMotionImport.IResource[] = [],
): IAutoMovieMotionImport.IReading {
  return {
    format,
    version: 2,
    digest: AutoMovieGeometryPicture.digestAutoMovieBytes(bytes),
    byteLength: bytes.byteLength,
    resources,
    options,
  };
}
