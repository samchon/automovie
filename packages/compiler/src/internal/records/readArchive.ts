import { AutoMovieGeometryPlainContentOperations as Plain, AutoMovieGeometryPicture } from "@automovie/geometry";

import { readDigest } from "../motion-archive/readDigest";
import type { IArchiveRow } from "./IArchiveRow";

/** Read the object of `writeArchive`. Damaged bytes hold no rows. */
export function readArchive(bytes: Uint8Array): readonly IArchiveRow[] {
  if (bytes.length < 32) return [];
  const rows: Uint8Array = bytes.subarray(32);
  return AutoMovieGeometryPicture.digestAutoMovieBytes(rows) === readDigest(bytes, 0)
    ? Plain.decodePlainContent(rows) as readonly IArchiveRow[]
    : [];
}
