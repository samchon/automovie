import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import type { ILineReader } from "./ILineReader";
import { createLineReader } from "./createLineReader";

/**
 * Retain a diagnostic suffix even when FFmpeg redraws a single progress line.
 *
 * Two rolling blocks avoid copying a full tail for each small chunk. The kept
 * text is for a person; a reader receives every line whole, however long.
 */
export function createFfmpegPipeLog(
  read?: (line: string) => void,
): IFfmpegPipeLog {
  const limit: number = 65536;
  const lines: ILineReader | undefined = read && createLineReader(read);
  let previous: string = "";
  let current: string = "";
  let received: number = 0;
  return {
    push(chunk: string): void {
      received += chunk.length;
      if (current.length + chunk.length > limit) {
        previous = current;
        current = chunk.slice(-limit);
      } else current += chunk;
      lines?.push(chunk);
    },
    truncated: (): boolean => received > limit,
    finish(): string {
      lines?.finish();
      const suffix: string = (previous + current).slice(-limit);
      previous = "";
      current = "";
      // Do not expose a split surrogate when the retained window starts
      // between the two code units of a non-BMP character.
      return /^[\uDC00-\uDFFF]/u.test(suffix) ? suffix.slice(1) : suffix;
    },
  };
}
