import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";

import type { IPlainEncoding } from "./IPlainEncoding";
import { PLAIN_LARGE } from "./PLAIN_LARGE";
import { encodePlainContent } from "./encodePlainContent";

/**
 * Give the digest by which an object stands in the name of another value. Null when it
 * is not large, because it is written in full there.
 */
export function digestPlainPart(
  value: object,
  kept: { get(item: object): { readonly digest: string | null } | undefined },
): string | null {
  const { bytes }: IPlainEncoding = encodePlainContent(value, undefined, kept);
  return bytes.length < PLAIN_LARGE
    ? null
    : digestSha256Bytes(bytes);
}
