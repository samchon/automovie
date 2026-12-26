import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { removeRunFolder } from "../bundle/removeRunFolder.ts";
import { runCases } from "./runCases.ts";

/** Play the working directory's case suites with a ledger folder of their own. */
export async function playPackageCases(args: readonly string[]): Promise<void> {
  const kept: string | undefined = process.env.CASE_LEDGER;
  const folder: string = kept ??
    fs.mkdtempSync(path.join(os.tmpdir(), "cases-"));
  process.env.CASE_LEDGER = folder;
  try {
    const passed: boolean = await runCases(
      process.cwd(),
      [...args],
      (line: string): void => console.log(line),
    );
    if (!passed) process.exitCode = 1;
  } finally {
    if (kept === undefined) removeRunFolder(folder);
  }
}
