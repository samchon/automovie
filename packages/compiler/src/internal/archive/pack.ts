import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { encode } from "../content";
import type { ISavedAnswer } from "../records/ISavedAnswer";

/** Write the answers of a product as bytes: their digest, then the data. */
export function pack(address: string, rows: ReadonlyMap<string, ISavedAnswer>): Uint8Array {
  const payload: Uint8Array = encode([address, rows]).bytes;
  return encode([AutoMovieGeometryPicture.digestAutoMovieBytes(payload), payload]).bytes.slice();
}
