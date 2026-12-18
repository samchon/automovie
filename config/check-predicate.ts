import fs from "node:fs";
import path from "node:path";
import { EvidenceChecker, EvidenceReporter, type IEvidenceCheckAnalysis } from "@wrtnlabs/evidence";

import { inspectPredicateStatements } from "./src/evidence/inspectPredicateStatements.ts";

/**
 * Checks the predicate statements of the cleanup targets from the repository
 * root.
 *
 * Prints the Evidence checker's report, then the statements that the
 * repository's policy refuses although the checker accepts them. Exits with the
 * checker's code, or 1 when the checker passes and the policy does not. Only
 * an exit code of 0 counts as complete.
 */
async function checkPredicate(root: string): Promise<number> {
  const analysis: IEvidenceCheckAnalysis = await EvidenceChecker.analyze(path.join(root, "evidence.config.ts"));
  process.stdout.write(`${EvidenceReporter.render(analysis.report, "text")}\n`);
  const problems: string[] = inspectPredicateStatements(analysis, root);
  process.stdout.write(
    problems.length === 0
      ? "Statement policy: no problem found.\n"
      : `Statement policy: ${problems.length} problems.\n${problems.map((problem: string): string => `  ${problem}`).join("\n")}\n`,
  );
  return analysis.report.exitCode !== 0 ? analysis.report.exitCode : problems.length === 0 ? 0 : 1;
}

checkPredicate(fs.realpathSync.native(process.cwd())).then(
  (code: number): void => {
    process.exitCode = code;
  },
  (error: unknown): void => {
    for (let cause: unknown = error; cause !== undefined; cause = cause instanceof Error ? cause.cause : undefined)
      process.stderr.write(`${cause instanceof Error ? (cause.stack ?? cause.message) : String(cause)}\n`);
    process.exitCode = 2;
  },
);
