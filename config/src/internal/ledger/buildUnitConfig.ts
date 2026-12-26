import * as os from "node:os";
import * as path from "node:path";
import type { ViteUserConfig } from "vitest/config";

import { bundledTests } from "../bundle/bundledTests.ts";
import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS.ts";
import { HANG_LIMIT_MS } from "./HANG_LIMIT_MS.ts";
import { integrationFiles } from "./integrationFiles.ts";
import { recordUnits } from "./recordUnits.ts";
import { resolveUnitWorkers } from "./resolveUnitWorkers.ts";
import { takeShard } from "./takeShard.ts";

/**
 * Build a package's test configuration, with its ledger where one is asked for.
 *
 * `AUTOMOVIE_TEST_SUITE=integration` selects the integration suites alone, and
 * `AUTOMOVIE_TEST_SHARD` a share of them. The ledger then requires that share.
 */
export function buildUnitConfig(
  root: string,
  limitMs: number = HANG_LIMIT_MS,
): ViteUserConfig {
  const ledger: string | undefined = process.env.UNIT_LEDGER;
  const strict: boolean = process.env.CHECK_INTEGRATION_LEDGER === "1";
  const integration: boolean = process.env.AUTOMOVIE_TEST_SUITE === "integration";
  const shard: string | undefined = process.env.AUTOMOVIE_TEST_SHARD;
  if (shard !== undefined && !integration) throw new Error("Only the integration suites are split into shares.");
  const all: string[] = strict || integration ? integrationFiles(root) : [];
  const files: string[] = takeShard(all, shard);
  if (strict && !ledger) throw new Error("Integration checks require a unit ledger.");
  if (integration && files.length === 0) throw new Error(`No integration suites under ${root}.`);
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
      // This cache keys a test file by its own text, so it would answer with an
      // earlier run's bundle after a source the test reaches has changed.
      fsModuleCache: false,
      include: [`src/**/*${integration ? ".integration" : ""}.test.{${SOURCE_ENDINGS.join(",")}}`],
      exclude: ["**/node_modules/**", "**/lib/**", ...all.filter((file: string): boolean => !files.includes(file))],
      testTimeout: limitMs,
      ...(ledger ? recordUnits(path.resolve(ledger, path.basename(root)), strict ? files : []) : {}),
    },
  };
}
