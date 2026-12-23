import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { createUnitLedger } from "./createUnitLedger.ts";
import { fatalReportFlags } from "./fatalReportFlags.ts";

/** Add the ledger to the reporters and let a dying worker leave its report. */
export function recordUnits(folder: string): NonNullable<ViteUserConfig["test"]> {
  return {
    reporters: ["default", "github-actions", createUnitLedger(folder)],
    setupFiles: [path.join(__dirname, "setupHeapUse.ts")],
    execArgv: fatalReportFlags(folder),
  };
}
