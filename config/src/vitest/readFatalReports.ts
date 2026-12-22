import * as fs from "node:fs";
import * as path from "node:path";

import type { IFatalReport } from "./IFatalReport.ts";

/** Read the diagnostic reports that dead workers left in `folder`, by file name. */
export function readFatalReports(folder: string): Map<string, IFatalReport> {
  return new Map(
    fs
      .readdirSync(folder)
      .filter((name: string): boolean => /^report\..*\.json$/u.test(name))
      .sort((a: string, b: string): number => (a < b ? -1 : 1))
      .map((name: string): [string, IFatalReport] => [
        name,
        JSON.parse(fs.readFileSync(path.join(folder, name), "utf8")),
      ]),
  );
}
