import { AutoMovieGeometryPicture } from "@automovie/geometry";

import { LARGE } from "./LARGE";
import { encode } from "./encode";

/**
 * Give the digest by which an object stands in the name of another value. Null when it
 * is not large, because it is written in full there.
 */
export function digestPart(
  value: object,
  kept: { get(item: object): { readonly digest: string | null } | undefined },
): string | null {
  const { bytes }: ReturnType<typeof encode> = encode(value, undefined, kept);
  return bytes.length < LARGE
    ? null
    : AutoMovieGeometryPicture.digestAutoMovieBytes(bytes);
}
