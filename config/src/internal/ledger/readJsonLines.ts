import * as fs from "node:fs";

/** Read every complete line, or nothing before the first one is written. */
export function readJsonLines<T>(file: string): T[] {
  if (!fs.existsSync(file)) return [];
  const text: string = fs.readFileSync(file, "utf8");
  return text
    .slice(0, text.lastIndexOf("\n") + 1)
    .split("\n")
    .filter((line: string): boolean => line !== "")
    .map((line: string): T => JSON.parse(line));
}
