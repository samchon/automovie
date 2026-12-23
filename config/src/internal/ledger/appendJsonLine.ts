import * as fs from "node:fs";

/** Append one value and return after the file holds it. */
export function appendJsonLine(file: string, value: object): void {
  fs.appendFileSync(file, `${JSON.stringify(value)}\n`);
}
