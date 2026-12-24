import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { ISavedAnswer } from "../records/ISavedAnswer";

/** Write the answers of a product as bytes: their digest as text, then the data. */
export function pack(address: string, rows: ReadonlyMap<string, ISavedAnswer>): Uint8Array {
  const payload: Uint8Array = encode([address, rows]).bytes;
  const checksum: string = AutoMovieGeometryPicture.digestAutoMovieBytes(payload);
  const bytes: Uint8Array = new Uint8Array(checksum.length + payload.length);
  for (let i: number = 0; i < checksum.length; ++i) bytes[i] = checksum.charCodeAt(i);
  bytes.set(payload, checksum.length);
  return bytes;
}
