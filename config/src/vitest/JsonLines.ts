import * as fs from "node:fs";

/**
 * One JSON value per line, readable while another process appends to it. Node
 * runs this source directly, which admits no namespace.
 */
export const JsonLines = { append, read };

/** Append one value and return after the file holds it. */
function append(file: string, value: object): void {
  fs.appendFileSync(file, `${JSON.stringify(value)}\n`);
}

/** Read every complete line, or nothing before the first one is written. */
function read<T>(file: string): T[] {
  if (!fs.existsSync(file)) return [];
  const text: string = fs.readFileSync(file, "utf8");
  return text
    .slice(0, text.lastIndexOf("\n") + 1)
    .split("\n")
    .filter((line: string): boolean => line !== "")
    .map((line: string): T => JSON.parse(line));
}
