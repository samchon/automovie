import fs from "node:fs";
import path from "node:path";
import { EvidenceChecker, EvidenceReporter, type IEvidenceCheckAnalysis } from "@wrtnlabs/evidence";

import { checkSatisfiedLines } from "./src/evidence/checkSatisfiedLines.ts";
import { inspectPredicateStatements } from "./src/evidence/inspectPredicateStatements.ts";

/**
 * Checks the predicate statements of the cleanup targets from the repository
 * root.
 *
 * Prints the Evidence checker's report, then the statements that the
 * repository's policy refuses although the checker accepts them, then the
 * sections that do not end with `- satisfied: true`. Exits with the checker's
 * code, or 1 when the checker passes and one of the others does not. Only an
 * exit code of 0 counts as complete.
 */
async function checkPackage(root: string, texts: Map<string, string>): Promise<number> {
  const analysis: IEvidenceCheckAnalysis = await EvidenceChecker.analyze(path.join(root, "evidence.config.ts"));
  process.stdout.write(`${EvidenceReporter.render(analysis.report, "text")}\n`);
  const problems: string[] = inspectPredicateStatements(analysis, root, texts);
  process.stdout.write(
    problems.length === 0
      ? "Statement policy: no problem found.\n"
      : `Statement policy: ${problems.length} problems.\n${problems.map((problem: string): string => `  ${problem}`).join("\n")}\n`,
  );
  return analysis.report.exitCode !== 0 ? analysis.report.exitCode : problems.length === 0 ? 0 : 1;
}

async function checkPredicate(): Promise<number> {
  const root: string = fs.realpathSync.native(process.cwd());
  const texts = new Map<string, string>();
  let code: number = 0;
  for (const name of ["archetypes", "motions"]) {
    const folder: string = path.join(root, "packages", name);
    try {
      code = Math.max(code, await checkPackage(folder, texts));
    } catch (error) {
      // The other checks still run, so one call shows everything.
      console.error(error);
      code = 2;
    }
    if (!checkSatisfiedLines(folder, root, (line: string): void => console.log(line))) code = Math.max(code, 1);
  }
  return code;
}

void checkPredicate().then((code: number): void => {
  process.exitCode = code;
});
