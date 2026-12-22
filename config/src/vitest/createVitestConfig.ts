import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { bundledTests } from "./bundledTests";
import { createUnitLedger } from "./createUnitLedger";

/**
 * Build the Vitest configuration for the package at `root`.
 *
 * With `UNIT_LEDGER` naming a folder, the run also records every verdict, heap
 * use and worker death under the package's name in it.
 */
export function createVitestConfig(
  root: string = process.cwd(),
): ViteUserConfig {
  const ledger: string | undefined = process.env.UNIT_LEDGER;
  return {
    root,
    plugins: [bundledTests()],
    esbuild: {
      jsx: "automatic",
    },
    test: {
      environment: "node",
      pool: "forks",
      fileParallelism: false,
      isolate: false,
      globalSetup: [path.join(__dirname, "setupBundle.ts")],
      // This cache keys a test file by its own text, so it would answer with an
      // earlier run's bundle after a source the test reaches has changed.
      fsModuleCache: false,
      include: ["src/**/*.test.{ts,tsx}"],
      exclude: ["**/node_modules/**", "**/lib/**"],
      testTimeout: 120_000,
      ...(ledger ? recorded(path.resolve(ledger, path.basename(root))) : {}),
    },
  };
}

/** Add the ledger to the reporters and let a dying worker leave its report. */
function recorded(folder: string): NonNullable<ViteUserConfig["test"]> {
  return {
    reporters: ["default", "github-actions", createUnitLedger(folder)],
    setupFiles: [path.join(__dirname, "setupHeapUse.ts")],
    execArgv: [
      "--report-on-fatalerror",
      "--report-exclude-env",
      `--report-directory=${folder}`,
    ],
  };
}
