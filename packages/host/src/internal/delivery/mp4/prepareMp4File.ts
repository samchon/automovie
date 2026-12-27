import type { IMp4File } from "./IMp4File";
import { readMp4File } from "./readMp4File";
import { shareMp4Readings } from "./shareMp4Readings";

/**
 * Read the boxes of one finished file when the first check asks for them, and
 * give the same boxes, or the same failure, to every later one.
 *
 * @param path The MP4 file, which no longer changes.
 */
export function prepareMp4File(path: string): () => Promise<IMp4File> {
  let file: Promise<IMp4File> | undefined;
  return (): Promise<IMp4File> => {
    file ??= readMp4File(path).then(shareMp4Readings);
    return file;
  };
}
