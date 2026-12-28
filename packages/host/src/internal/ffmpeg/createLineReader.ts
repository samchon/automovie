import type { ILineReader } from "./ILineReader";

/**
 * Hand on each line as it ends, whole and without its line break, and keep only the
 * line that has not ended yet.
 */
export function createLineReader(read: (line: string) => void): ILineReader {
  let partial: string = "";
  return {
    push(chunk: string): void {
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
    finish(): void {
      if (partial.length !== 0) read(partial);
      partial = "";
    },
  };
}
