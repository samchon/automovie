import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";

/** Copy the visible bytes of a buffer or view into a buffer of their own. */
export function ownBinary(value: ArrayBuffer | ArrayBufferView): unknown {
  return Plain.decodePlainContent(Plain.encodePlainContent(value).bytes);
}
