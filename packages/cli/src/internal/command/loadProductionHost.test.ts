import type { AutoMovieHostCommand } from "@automovie/host";
import assert from "node:assert/strict";
import { test } from "vitest";

import { loadProductionHost } from "./loadProductionHost";

test("loads only the production command entry once per dispatch", (): void => {
  const calls: string[] = [];
  const host: typeof AutoMovieHostCommand = {} as typeof AutoMovieHostCommand;
  const loaded: typeof AutoMovieHostCommand = loadProductionHost("film", Object.assign(
    (entry: string): { AutoMovieHostCommand: typeof AutoMovieHostCommand } => {
      calls.push(entry);
      return { AutoMovieHostCommand: host };
    },
    {
      resolve(specifier: string): string {
        calls.push(specifier);
        return "film/command";
      },
    },
  ));
  assert.equal(loaded, host);
  assert.deepEqual(calls, ["@automovie/host/command", "film/command"]);
});

test("reports missing host once and preserves failures inside an installed host", (): void => {
  const fault: NodeJS.ErrnoException = Object.assign(
    new Error("missing internal dependency"),
    { code: "MODULE_NOT_FOUND" },
  );
  const fail: () => never = (): never => {
    throw fault;
  };
  assert.throws(
    (): void => {
      loadProductionHost("film", Object.assign(fail, { resolve: fail }));
    },
    /pnpm add -D @automovie\/host/u,
  );
  assert.throws(
    (): void => {
      loadProductionHost("film", Object.assign(fail, { resolve: (): string => "film/command" }));
    },
    (error: unknown): boolean => error === fault,
  );
});
