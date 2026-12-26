import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import { test } from "vitest";
import type { ViteUserConfig } from "vitest/config";

import { SOURCE_ENDINGS } from "../workspace/SOURCE_ENDINGS";
import { buildUnitConfig } from "./buildUnitConfig";
import { integrationFiles } from "./integrationFiles";

test("integration coverage finds nested owner suites and keeps the original gate", (): void => {
  const root: string = process.cwd();
  const config: ViteUserConfig = buildUnitConfig(root);
  const files: string[] = integrationFiles(root);
  assert.ok(files.includes("src/internal/ledger/buildUnitConfig.integration.test.ts"));
  function selected(file: string): boolean {
    function matches(pattern: string): boolean {
      return minimatch(file, pattern);
    }
    return !!config.test?.include?.some(matches) && !config.test.exclude?.some(matches);
  }
  for (const file of files) assert.ok(selected(file), file);
  for (const ending of SOURCE_ENDINGS) {
    assert.ok(selected(`src/play.integration.test.${ending}`));
    assert.equal(selected(`src/play.test.${ending}`), process.env.AUTOMOVIE_TEST_SUITE !== "integration");
    assert.equal(selected(`src/lib/play.integration.test.${ending}`), false);
  }
});
