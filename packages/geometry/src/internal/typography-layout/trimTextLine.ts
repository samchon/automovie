/** What a broken line draws: no spaces at its end, and a soft hyphen shown. */
export function trimTextLine(line: string): string {
  return line.replace(/[ \t\u200B]+$/u, "").replace(/\u00AD$/u, "\u2010").replace(
    /\u200B/gu,
    "",
  );
}
