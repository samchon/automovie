import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { buildUnitConfig } from "./buildUnitConfig.ts";
import { caseLedger } from "./caseLedger.ts";
import { createCaseSequencer } from "./createCaseSequencer.ts";
import { fatalReportFlags } from "./fatalReportFlags.ts";

/** Build a package's case configuration upon its unit configuration. */
export function buildCasesConfig(
  include: readonly string[],
  root: string,
): ViteUserConfig {
  const base: ViteUserConfig = buildUnitConfig(root);
  const folder: string = caseLedger(root);
  return {
    ...base,
    test: {
      ...base.test,
      // `runCases` holds each case to its own limit from outside.
      pool: "forks",
      include: [...include],
      runner: path.join(__dirname, "CaseRunner.ts"),
      sequence: { sequencer: createCaseSequencer(folder) },
      setupFiles: [path.join(__dirname, "setupHeapUse.ts")],
      execArgv: fatalReportFlags(folder),
    },
  };
}
