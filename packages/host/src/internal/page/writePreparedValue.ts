import { AutoMovieCompiler } from "@automovie/compiler";

import { hashBytes } from "../file/hashBytes";
import type { IPreparedValue } from "./IPreparedValue";

/** Write a prepared value as the 32 bytes of the hash of the rest, then the rest. */
export function writePreparedValue(value: IPreparedValue): Uint8Array {
  const rest: Uint8Array = AutoMovieCompiler.encode(value);
  const bytes: Uint8Array = new Uint8Array(32 + rest.length);
  bytes.set(Buffer.from(hashBytes(rest), "hex"));
  bytes.set(rest, 32);
  return bytes;
}
