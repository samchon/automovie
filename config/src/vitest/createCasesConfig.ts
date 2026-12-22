import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { caseLedger } from "./caseLedger";
import { createCaseSequencer } from "./createCaseSequencer";
import { createVitestConfig } from "./createVitestConfig";
import { fatalReportFlags } from "./fatalReportFlags";

/**
 * Build the configuration of a package's heavy case suites, which `runCases`
 * plays.
 *
 * @param include The suites' files.
 */
export function createCasesConfig(
  include: readonly string[],
  root: string = process.cwd(),
): ViteUserConfig {
  const base: ViteUserConfig = createVitestConfig(root);
  const folder: string = caseLedger(root);
  return {
    ...base,
    test: {
      ...base.test,
      include: [...include],
      runner: path.join(__dirname, "CaseRunner.ts"),
      sequence: { sequencer: createCaseSequencer(folder) },
      setupFiles: [path.join(__dirname, "setupHeapUse.ts")],
      execArgv: fatalReportFlags(folder),
    },
  };
}
