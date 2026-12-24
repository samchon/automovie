import * as path from "node:path";

import { runSource } from "./runSource.ts";

/** Run the program that this process's first argument names. */
export async function runNamedProgram(): Promise<void> {
  const program: string = path.resolve(process.argv[2]!);
  process.argv.splice(1, 2, program);
  await runSource(process.cwd(), program);
}
