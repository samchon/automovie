import assert from "node:assert/strict";
import { test } from "vitest";

import { CLI_USAGE } from "./CLI_USAGE";
import { loadProductionHost } from "./loadProductionHost";

test("loads only the production executable once", async (): Promise<void> => {
  const calls: string[] = [];
  const host: { run(): Promise<number> } = {
    run: async (): Promise<number> => 0,
  };
  const loaded: {
    run(
      argv: readonly string[],
      root: string,
      commandDirectory: string,
    ): Promise<number>;
  } = await loadProductionHost(
    "film",
    (specifier: string): string => {
      calls.push(specifier);
      return "film/executable";
    },
    async (entry: string): Promise<{ run(): Promise<number> }> => {
      calls.push(entry);
      return host;
    },
  );
  assert.equal(loaded, host);
  assert.deepEqual(calls, ["@automovie/host/executable", "film/executable"]);
});

test("reports missing host once and preserves failures inside an installed host", async (): Promise<void> => {
  const fault: NodeJS.ErrnoException = Object.assign(
    new Error("missing internal dependency"),
    { code: "MODULE_NOT_FOUND" },
  );
  const fail: () => never = (): never => {
    throw fault;
  };
  await assert.rejects(loadProductionHost("film", fail, fail), (error: unknown): boolean => {
    assert.ok(error instanceof Error);
    assert.equal(error.cause, fault);
    assert.match(error.message, /film/u);
    for (const guidance of [error.message, CLI_USAGE]) {
      assert.match(guidance, /"@automovie\/host": "catalog:automovie"/u);
      assert.match(guidance, /devDependencies/u);
      assert.match(guidance, /pnpm install/u);
      assert.match(guidance, /pnpm add -D @automovie\/host@<version>/u);
      assert.match(guidance, /automovie --version/u);
    }
    return true;
  });
  await assert.rejects(
    loadProductionHost("film", () => "film/executable", fail),
    (error: unknown): boolean => error === fault,
  );
});
