import * as fs from "node:fs";
import * as path from "node:path";

import { describeFatalReport } from "./describeFatalReport.ts";

/** Publish each dead worker's report in file order, even when another stopped mid-write. */
export function readFatalReports(folder: string, log: (line: string) => void): void {
  const errors: Error[] = [];
  const names = fs.readdirSync(folder).filter((name) => /^report\..*\.json$/u.test(name));
  for (const name of names.sort((a, b) => a < b ? -1 : a > b ? 1 : 0)) {
    let lines: string[];
    try {
      const text = fs.readFileSync(path.join(folder, name), "utf8");
      lines = describeFatalReport(JSON.parse(text));
    } catch (cause) {
      errors.push(new Error(`Cannot read ${name}`, { cause }));
      continue;
    }
    for (const line of lines) log(line);
  }
  if (errors.length) throw new AggregateError(errors, "Incomplete worker reports");
}
