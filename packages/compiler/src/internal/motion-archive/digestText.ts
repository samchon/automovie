import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { needsExactIdentity } from "./needsExactIdentity";

/** Preserve the UTF-8 header field except where legacy program identities were ambiguous. */
export function digestText(text: string): string {
  if (!needsExactIdentity(text))
    return AutoMovieGeometryPicture.digestAutoMovieBytes(new TextEncoder().encode(text));
  // No UTF-8 text starts with FF. Encode the entire exceptional string as UTF-16LE.
  const bytes = new Uint8Array(1 + 2 * text.length);
  bytes[0] = 0xff;
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < text.length; ++i)
    view.setUint16(1 + 2 * i, text.charCodeAt(i), true);
  return AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}
