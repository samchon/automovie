import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { bundledTests } from "../bundle/bundledTests.ts";
import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import { HANG_LIMIT_MS } from "./HANG_LIMIT_MS.ts";
import { resolveUnitWorkers } from "./resolveUnitWorkers.ts";
import { unitFolder } from "./unitFolder.ts";

/** Build a package's test configuration, with its ledger where one is asked for. */
export function buildUnitConfig(root: string): ViteUserConfig {
  // The selected test root can differ from the workspace loading Config.
  const workspace = createRequire(path.resolve("package.json"));
  const config = createRequire(workspace.resolve("@automovie/config"));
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
      globalSetup: [config.resolve("./internal/bundle/setupBundle.ts")],
      setupFiles: ["forgetModules.ts", ...(folder === undefined ? [] : ["setupHeapUse.ts"])]
        .map((name) => config.resolve(`./internal/ledger/${name}`)),
      // This cache keys a test file by its own text, so it would answer with an
      // earlier run's bundle after a source the test reaches has changed.
      fsModuleCache: false,
      include: [`src/**/*.test.{${SOURCE_ENDINGS.join(",")}}`],
      exclude: ["**/node_modules/**", "**/lib/**"],
      testTimeout: HANG_LIMIT_MS,
      ...(folder === undefined ? {} : recording(folder, config)),
    },
  };
}

/** Keep the reporter, worker and step ledger out of ordinary test startup. */
function recording(folder: string, config: NodeJS.Require): NonNullable<ViteUserConfig["test"]> {
  const { recordUnits } = config("./internal/ledger/recordUnits.ts") as typeof import("./recordUnits.ts");
  return recordUnits(folder, config.resolve("./internal/ledger/StepRunner.ts"), HANG_LIMIT_MS);
}
