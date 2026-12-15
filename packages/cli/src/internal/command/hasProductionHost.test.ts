import assert from "node:assert/strict";
import { test } from "vitest";

import { hasProductionHost } from "./hasProductionHost";

test("probes only the optional host manifest and only once", (): void => {
  const queries: string[] = [];
  assert.equal(
    hasProductionHost((specifier: string): string => {
      queries.push(specifier);
      return "production/host/package.json";
    }),
    true,
  );
  assert.deepEqual(queries, ["@automovie/host/package.json"]);
});

test("only an absent peer permits a scaffold-only import", (): void => {
  const missing: NodeJS.ErrnoException = Object.assign(new Error(), {
    code: "MODULE_NOT_FOUND",
  });
  assert.equal(
    hasProductionHost((): never => {
      throw missing;
    }),
    false,
  );
  const malformed: NodeJS.ErrnoException = Object.assign(new Error(), {
    code: "ERR_INVALID_PACKAGE_CONFIG",
  });
  assert.throws(
    (): boolean => hasProductionHost((): never => {
      throw malformed;
    }),
    (error: unknown): boolean => error === malformed,
  );
});
