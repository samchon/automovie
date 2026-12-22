import * as path from "node:path";

import { runSource } from "./src/vitest/runSource.ts";

/**
 * Runs a TypeScript program of the package in the working directory.
 *
 *   node ../../config/run-source.ts <program> [<argument>...]
 *
 * The program reads its arguments from `process.argv` as if Node ran it
 * directly.
 */
async function main(): Promise<void> {
  const program: string = path.resolve(process.argv[2]!);
  process.argv.splice(1, 2, program);
  await runSource(process.cwd(), program);
}
void main();
