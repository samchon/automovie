import type { IArrayDescription } from "./IArrayDescription";
import type { IOpenArchive } from "./IOpenArchive";
import type { IReadArrayArchiveProps } from "./IReadArrayArchiveProps";
import { openArrayArchive } from "./openArrayArchive";

/**
 * Check a file of `writeArrayArchive` and give its document with an
 * `IArrayDescription` in place of every array. No array is unpacked, so a packed one
 * is checked by the digest alone.
 *
 * @throws {Error} For a damaged file, or other metadata than expected.
 */
export function describeArrayArchive(
  props: Pick<IReadArrayArchiveProps, "bytes" | "metadata" | "digest">,
): IOpenArchive {
  return openArrayArchive(
    props,
    ({ reference, length }): IArrayDescription => ({
      type: reference.$array,
      length,
    }),
  );
}
