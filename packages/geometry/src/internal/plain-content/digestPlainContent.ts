import { digestSha256Bytes } from "../picture-encoding/digestSha256Bytes";

import { encodePlainContent } from "./encodePlainContent";

/**
 * Name plain data by its content, as `sha256:` and 64 lower-case hexadecimal digits.
 *
 * The order in which the fields of a record or the keys of a map were set does not count.
 *
 * @throws {TypeError} When the value holds something that is not plain data.
 */
export function digestPlainContent(value: unknown): string {
  return digestSha256Bytes(encodePlainContent(value).bytes);
}
