/** Break text at spaces into lines of at most `width` characters. */
export function wrapHelpText(text: string, width: number): string[] {
  const lines: string[] = [];
  let line: string = "";
  for (const word of text.split(" "))
    if (line === "") line = word;
    else if (line.length + 1 + word.length <= width) line += ` ${word}`;
    else {
      lines.push(line);
      line = word;
    }
  lines.push(line);
  return lines;
}
