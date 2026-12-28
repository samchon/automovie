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
  );
}
