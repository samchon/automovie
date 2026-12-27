import {
  AutoMovieGeometryPicture,
  AutoMovieGeometryPlainContentOperations as Plain,
} from "@automovie/geometry";

import { writeDigest } from "../motion-archive/writeDigest";
import type { IArchiveRow } from "./IArchiveRow";

/** Write answers as the object that goes into the storage of the host: 32 bytes with the digest of the rest, and the rows. */
export function writeArchive(rows: readonly IArchiveRow[]): Uint8Array {
  const encoded: Uint8Array = Plain.encodePlainContent(rows).bytes;
  const bytes: Uint8Array = new Uint8Array(32 + encoded.length);
  writeDigest(bytes, 0, AutoMovieGeometryPicture.digestAutoMovieBytes(encoded));
  bytes.set(encoded, 32);
  return bytes;
}
