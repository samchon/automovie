import { EvidenceCommand } from "@wrtnlabs/evidence";

import { checkSatisfiedLines } from "./src/evidence/checkSatisfiedLines.ts";

/**
 * Checks the predicate statements of the package in the working directory.
 *
 *   node ../../config/check-evidence.ts [<option of evidence check>...]
 *
 * Runs `evidence check` with the given options, then checks the `- satisfied:`
 * line of every section below `predicate/`, also when the first check failed.
 * Exits with the checker's code, or 1 when only the lines fail.
 */
async function main(): Promise<void> {
  let code: number;
  try {
    code = await EvidenceCommand.main(["check", ...process.argv.slice(2)]);
  } catch (error) {
    console.error(error);
    code = 2;
  }
  const satisfied: boolean = checkSatisfiedLines(process.cwd(), process.cwd(), (line: string): void => console.log(line));
  process.exitCode = code !== 0 ? code : satisfied ? 0 : 1;
}
void main();
