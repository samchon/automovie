import * as os from "node:os";
import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { bundledTests } from "../bundle/bundledTests.ts";
import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import { HANG_LIMIT_MS } from "./HANG_LIMIT_MS.ts";
import { recordUnits } from "./recordUnits.ts";
import { resolveUnitWorkers } from "./resolveUnitWorkers.ts";
import { unitFolder } from "./unitFolder.ts";

/** Build a package's test configuration, with its ledger where one is asked for. */
export function buildUnitConfig(
  root: string,
  limitMs: number = HANG_LIMIT_MS,
): ViteUserConfig {
  const folder: string | undefined = unitFolder(root);
  const maxWorkers: number = resolveUnitWorkers(
    os.availableParallelism(),
    process.env.UNIT_WORKERS,
  );
  return {
    root,
    plugins: [bundledTests()],
    esbuild: {
      jsx: "automatic",
    },
    test: {
      environment: "node",
      pool: "forks",
      fileParallelism: maxWorkers > 1,
      maxWorkers,
      isolate: false,
      globalSetup: [path.join(__dirname, "../bundle/setupBundle.ts")],
      setupFiles: ["forgetModules.ts", ...(folder === undefined ? [] : ["setupHeapUse.ts"])]
        .map((name) => path.join(__dirname, name)),
      // This cache keys a test file by its own text, so it would answer with an
      // earlier run's bundle after a source the test reaches has changed.
      fsModuleCache: false,
      include: [`src/**/*.test.{${SOURCE_ENDINGS.join(",")}}`],
      exclude: ["**/node_modules/**", "**/lib/**"],
      testTimeout: limitMs,
      ...(folder === undefined ? {} : recordUnits(folder, limitMs)),
    },
  };
}
