import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

import { runCases } from "./src/vitest/runCases.ts";

/**
 * Plays the case suites of the package in the working directory.
 *
 *   pnpm --filter <package> test:cases [-t <name>] [<path>] [--shard=<n>/<m>]
 *
 * The arguments are Vitest's. `CASE_LEDGER` names a folder that keeps every
 * verdict, each begun step and the reports of dead workers under the package's
 * name. Exits with 1 unless every selected case passed or was skipped.
 */
async function main(): Promise<void> {
  const kept: string | undefined = process.env.CASE_LEDGER;
  const folder: string = kept ?? fs.mkdtempSync(path.join(os.tmpdir(), "cases-"));
  process.env.CASE_LEDGER = folder;
  try {
    const passed: boolean = await runCases(
      process.cwd(),
      process.argv.slice(2),
      (line: string): void => console.log(line),
    );
    if (!passed) process.exitCode = 1;
  } finally {
    if (kept === undefined) fs.rmSync(folder, { recursive: true, force: true });
  }
}
void main();
