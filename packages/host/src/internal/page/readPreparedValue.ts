import { AutoMovieCompiler } from "@automovie/compiler";

import { hashBytes } from "../file/hashBytes";
import type { IPreparedValue } from "./IPreparedValue";

/** Read the bytes of `writePreparedValue`. Null when they are damaged or belong to another address. */
export function readPreparedValue(
  bytes: Uint8Array,
  address: string,
): IPreparedValue | null {
  if (bytes.length < 32) return null;
  const rest: Uint8Array = bytes.subarray(32);
  if (Buffer.from(bytes.subarray(0, 32)).toString("hex") !== hashBytes(rest))
    return null;
  const value: IPreparedValue = AutoMovieCompiler.decode(
    rest,
  ) as IPreparedValue;
  return value.address === address ? value : null;
}
