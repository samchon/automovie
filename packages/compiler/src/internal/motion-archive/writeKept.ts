import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { IKeptHead } from "./IKeptHead";
import { writeDigest } from "./writeDigest";

/**
 * Write the object that a session puts into the storage of the host: 8 bytes with
 * the length of the head, 32 with its digest, the head, and the stored motion.
 */
export function writeKept(head: IKeptHead, stored: Uint8Array): Uint8Array {
  const first: Uint8Array = encode(head).bytes;
  const bytes: Uint8Array = new Uint8Array(40 + first.length + stored.length);
  new DataView(bytes.buffer).setFloat64(0, first.length, true);
  writeDigest(bytes, 8, AutoMovieGeometryPicture.digestAutoMovieBytes(first));
  bytes.set(first, 40);
  bytes.set(stored, 40 + first.length);
  return bytes;
}
