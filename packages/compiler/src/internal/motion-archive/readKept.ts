import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { decode } from "../content";
import type { IKeptHead } from "./IKeptHead";
import { readDigest } from "./readDigest";

/** Take the object of `writeKept` apart. Undefined when its head is damaged. The motion is not tested here. */
export function readKept(
  bytes: Uint8Array,
): { readonly head: IKeptHead; readonly stored: Uint8Array } | undefined {
  if (bytes.length < 40) return undefined;
  const size: number = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getFloat64(
    0,
    true,
  );
  if (!Number.isSafeInteger(size) || size < 0 || size > bytes.length - 40)
    return undefined;
  const first: Uint8Array = bytes.subarray(40, 40 + size);
  if (
    AutoMovieGeometryPicture.digestAutoMovieBytes(first) !==
    readDigest(bytes, 8)
  )
    return undefined;
  return {
    head: decode(first) as IKeptHead,
    stored: bytes.subarray(40 + size),
  };
}
