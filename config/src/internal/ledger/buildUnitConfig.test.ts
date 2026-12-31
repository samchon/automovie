import assert from "node:assert/strict";
import * as path from "node:path";
import { test, vi } from "vitest";
import type { ViteUserConfig } from "vitest/config";

import { buildUnitConfig } from "./buildUnitConfig.ts";

type Settings = NonNullable<ViteUserConfig["test"]>;

test("the configured module reset gives two successive suites fresh imports", async () => {
  vi.stubEnv("UNIT_LEDGER", "/ledger");
  try {
    const { setupFiles } = buildUnitConfig("/workspace/package").test!;
    const setups = [setupFiles ?? []].flat();
    const reset = setups.find((file) => path.basename(file) === "forgetModules.ts");
    assert.ok(reset);
    vi.resetModules();
    const seen = new Set([await import("./unitFolder.ts")]);
    for (const suite of ["first", "second"]) {
      // Vitest invalidates the setup module on each file load, but any imports
      // from the preceding file are still live until the setup resets them.
      await import(`${reset.replaceAll("\\", "/")}?suite=${suite}`);
      const imported = await import("./unitFolder.ts");
      assert.ok(!seen.has(imported), suite);
      assert.equal(imported.unitFolder("/workspace/" + suite), path.resolve("/ledger", suite));
      seen.add(imported);
    }
    assert.equal(seen.size, 3);
  } finally {
    vi.unstubAllEnvs();
  }
});

test("a run with a ledger keeps the settings of a run without one, the reset of the modules among them", (): void => {
  const build = (ledger: string): Settings => {
    vi.stubEnv("UNIT_LEDGER", ledger);
    try {
      return buildUnitConfig("/workspace/package").test!;
    } finally {
      vi.unstubAllEnvs();
    }
  };
  const names = ({ setupFiles }: Settings): readonly string[] =>
    [setupFiles ?? []].flat().map((file) => path.basename(file));
  const plain: Settings = build("");
  const recorded: Settings = build("/ledger");
  assert.deepEqual(names(plain), ["forgetModules.ts"]);
  assert.deepEqual(names(recorded), ["forgetModules.ts", "setupHeapUse.ts"]);
  const { pool: _pool, setupFiles: _setupFiles, ...rest } = plain;
  const { pool: _limited, setupFiles: _all, runner, reporters, execArgv, ...others } = recorded;
  assert.deepEqual(others, rest);
  assert.equal(path.basename(runner!), "StepRunner.ts");
  assert.ok(reporters);
  assert.ok(execArgv);
});
