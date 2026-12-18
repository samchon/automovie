import { AutoMovieCorePicture } from "@automovie/core";
import type { IAutoMovieMotionImport } from "@automovie/interface";

import { MOTION_READER_VERSIONS } from "./MOTION_READER_VERSIONS";

/** Identify one read by its bytes, reader version and declared options. */
export function recordMotionReading(
  format: IAutoMovieMotionImport.IReading["format"],
  bytes: Uint8Array,
  options: IAutoMovieMotionImport.IReading["options"] = null,
  resources: IAutoMovieMotionImport.IResource[] = [],
): IAutoMovieMotionImport.IReading {
  return {
    format,
    version: MOTION_READER_VERSIONS[format],
    digest: AutoMovieCorePicture.digestAutoMovieBytes(bytes),
    byteLength: bytes.byteLength,
    resources,
    options,
  };
}
