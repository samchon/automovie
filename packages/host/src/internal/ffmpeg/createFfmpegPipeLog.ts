import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";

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
  let previous: string = "";
  let current: string = "";
  let partial: string = "";
  let received: number = 0;
  return {
    push(chunk: string): void {
      received += chunk.length;
      if (current.length + chunk.length > limit) {
        previous = current;
        current = chunk.slice(-limit);
      } else current += chunk;
      if (read === undefined) return;
      let start: number = 0;
      for (;;) {
        const end: number = chunk.indexOf("\n", start);
        if (end === -1) break;
        partial += chunk.slice(start, end);
        read(partial.endsWith("\r") ? partial.slice(0, -1) : partial);
        partial = "";
        start = end + 1;
      }
      partial += chunk.slice(start);
    },
    truncated: (): boolean => received > limit,
    finish(): string {
      if (partial.length !== 0) read?.(partial);
      const suffix: string = (previous + current).slice(-limit);
      previous = "";
      current = "";
      partial = "";
      // Do not expose a split surrogate when the retained window starts
      // between the two code units of a non-BMP character.
      return /^[\uDC00-\uDFFF]/u.test(suffix) ? suffix.slice(1) : suffix;
    },
  };
}
