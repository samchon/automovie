import { decode, encode } from "../content";

/** Copy the visible bytes of a buffer or view into a buffer of their own. */
export function ownBinary(value: ArrayBuffer | ArrayBufferView): unknown {
  return decode(encode(value).bytes);
}
