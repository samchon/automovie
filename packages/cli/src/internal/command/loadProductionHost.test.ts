import assert from "node:assert/strict";
import { test } from "vitest";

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
  await assert.rejects(
    loadProductionHost("film", fail, fail),
    /pnpm add -D @automovie\/host/u,
  );
  await assert.rejects(
    loadProductionHost("film", () => "film/executable", fail),
    (error: unknown): boolean => error === fault,
  );
});
