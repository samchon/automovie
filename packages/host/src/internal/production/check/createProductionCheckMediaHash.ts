import { createStableFileReader } from "../../file/createStableFileReader";
import { hashFile } from "../../file/hashFile";

/**
 * Reuse a media digest within one verification while the file identity is
 * unchanged.
 */
export function createProductionCheckMediaHash(): (
  file: string,
) => Promise<string> {
  return createStableFileReader(
    hashFile,
    (file: string): Error =>
      new Error(
        `The media file changed while verifying its bytes: ${file}. Run check again.`,
      ),
    (file, info) => {
      if (!info.isFile())
        throw Object.assign(new Error(`Expected a regular media file at ${file}.`), {
          code: info.isDirectory() ? "EISDIR" : "ERR_NOT_REGULAR_FILE",
        });
    },
  );
}
