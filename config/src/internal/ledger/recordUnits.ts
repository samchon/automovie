import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";
import {
  ForksPoolWorker,
  type PoolOptions,
  type PoolWorker,
} from "vitest/node";

import { FILE_LIMIT_MS } from "./FILE_LIMIT_MS.ts";
import { appendJsonLine } from "./appendJsonLine.ts";
import { createLimitedWorker } from "./createLimitedWorker.ts";
import { createUnitLedger } from "./createUnitLedger.ts";
import { fatalReportFlags } from "./fatalReportFlags.ts";
import { relativeFile } from "./relativeFile.ts";

/**
 * Add the ledger to the reporters, let a dying worker leave its report and stop
 * a file that never ends.
 */
export function recordUnits(
  folder: string,
  integrations: readonly string[],
): NonNullable<ViteUserConfig["test"]> {
  return {
    pool: {
      name: "limited-forks",
      createPoolWorker: (options: PoolOptions): PoolWorker =>
        createLimitedWorker({
          options,
          limitMs: FILE_LIMIT_MS,
          create: (own: PoolOptions): PoolWorker => new ForksPoolWorker(own),
          onStop(name: string): void {
            const file: string = relativeFile(options.project.config.root, name);
            const reason: string = `Stopped after its limit of ${FILE_LIMIT_MS} ms.`;
            options.project.vitest.logger.error(
              `not finished: ${file}\n${reason}`,
            );
            appendJsonLine(path.join(folder, "units.jsonl"), {
              file,
              state: "not finished",
              ms: FILE_LIMIT_MS,
              reason,
            });
          },
        }),
    },
    reporters: ["default", "github-actions", createUnitLedger(folder, integrations)],
    setupFiles: [path.join(__dirname, "setupHeapUse.ts")],
    execArgv: fatalReportFlags(folder),
  };
}
