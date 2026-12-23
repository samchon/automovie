import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";

/**
 * Retain a diagnostic suffix even when FFmpeg redraws a single progress line.
 *
 * Two rolling blocks avoid copying a full tail for each small chunk. The
 * diagnostic budget is 64 Ki UTF-16 code units. The reference decoder runs
 * with -nostats and needs every line. Refuse an oversized record rather
 * than silently dropping a timestamp or detector event.
 */
export function createFfmpegPipeLog(
  read?: (line: string) => void,
): IFfmpegPipeLog {
  const limit: number = 65536;
  let previous: string = "";
  let current: string = "";
  let partial: string = "";
  let received: number = 0;
  function append(text: string): void {
    if (partial.length + text.length > limit)
      throw new Error("FFmpeg reference log line exceeds 65536 code units");
    partial += text;
  }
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
        append(chunk.slice(start, end));
        read(partial.endsWith("\r") ? partial.slice(0, -1) : partial);
        partial = "";
        start = end + 1;
      }
      append(chunk.slice(start));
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
