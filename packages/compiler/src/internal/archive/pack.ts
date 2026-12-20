import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { IQuery } from "../memo";

export function pack(address: string, rows: ReadonlyMap<string, ReturnType<IQuery["execute"]>>): Uint8Array {
  const payload: Uint8Array = encode([address, rows]).bytes;
  const checksum: Uint8Array = new TextEncoder().encode(AutoMovieGeometryPicture.digestAutoMovieBytes(payload));
  const bytes: Uint8Array = new Uint8Array(checksum.length + payload.length);
  bytes.set(checksum);
  bytes.set(payload, checksum.length);
  return bytes;
}
