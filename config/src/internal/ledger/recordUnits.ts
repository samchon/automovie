import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";
import {
  ForksPoolWorker,
  type PoolOptions,
  type PoolWorker,
} from "vitest/node";

import { FILE_LIMIT_MS } from "./FILE_LIMIT_MS.ts";
import type { IUnitStep } from "./IUnitStep";
import { STEP_LIMIT_MS } from "./STEP_LIMIT_MS.ts";
import { appendJsonLine } from "./appendJsonLine.ts";
import { createLimitedWorker } from "./createLimitedWorker.ts";
import { createUnitLedger } from "./createUnitLedger.ts";
import { fatalReportFlags } from "./fatalReportFlags.ts";
import { readLastStep } from "./readLastStep.ts";
import { relativeFile } from "./relativeFile.ts";

/**
 * Add the ledger to the reporters, let a dying worker leave its report and stop
 * a test, hook or file that never ends. What it states replaces what the
 * configuration states under the same name, so `buildUnitConfig` names every
 * setup file itself.
 */
export function recordUnits(
  folder: string,
  testLimitMs: number = STEP_LIMIT_MS,
): NonNullable<ViteUserConfig["test"]> {
  const stepLimitMs: number = Math.max(STEP_LIMIT_MS, testLimitMs);
  const limitMs: number = Math.max(FILE_LIMIT_MS, stepLimitMs);
  return {
    pool: {
      name: "limited-forks",
      createPoolWorker: (options: PoolOptions): PoolWorker =>
        createLimitedWorker({
          options,
          limitMs,
          stepLimitMs,
          create: (own: PoolOptions): PoolWorker => new ForksPoolWorker(own),
          readStep(name: string): IUnitStep | undefined {
            const file: string = relativeFile(options.project.config.root, name);
            return readLastStep(path.join(folder, "steps.jsonl"), file);
          },
          onStop(
            name: string,
            step: IUnitStep | undefined,
            replayed: boolean,
            limit,
          ): void {
            const file: string = relativeFile(options.project.config.root, name);
            const reason: string = `Stopped at the ${limit.kind} limit of ${limit.limitMs} ms after ${limit.elapsedMs} ms${step === undefined ? "" : ` in "${step.name}"`}${replayed ? ", and the file is played again without it" : ""}.`;
            options.project.vitest.logger.error(
              `not finished: ${file}\n${reason}`,
            );
            if (replayed)
              appendJsonLine(path.join(folder, "stopped.jsonl"), { ...step, stop: limit });
            appendJsonLine(path.join(folder, "units.jsonl"), {
              file,
              ...(replayed ? { id: step!.id, test: step!.name } : {}),
              state: "not finished",
              stop: { ...limit, phase: step?.phase ?? "loading", enteredAt: step?.enteredAt },
              reason,
            });
          },
        }),
    },
    runner: path.join(__dirname, "StepRunner.ts"),
    reporters: ["default", "github-actions", createUnitLedger(folder, process.env.GITHUB_OUTPUT)],
    execArgv: fatalReportFlags(folder),
  };
}
