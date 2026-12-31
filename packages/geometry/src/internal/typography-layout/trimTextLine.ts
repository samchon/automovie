import { LINE_END_SPACES } from "./LINE_END_SPACES";

/** What a broken line draws: no spaces at its end, and a soft hyphen shown. */
export function trimTextLine(line: string): string {
  return line
    .replace(LINE_END_SPACES, "")
    .replace(/\u00AD$/u, "\u2010")
    .replace(/\u200B/gu, "");
}
