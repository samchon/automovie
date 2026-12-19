import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnusedFiles } from "./IUnusedFiles";
import { classifyUnusedFiles } from "./classifyUnusedFiles";

test("keeps what the entry and executables reach and deletes the rest with its tests", () => {
  const imports = new Map<string, string[]>([
    ["src/index.ts", ["src/used.ts"]],
    ["src/executable/run.ts", ["src/tool.ts"]],
    ["src/executable/run.test.ts", ["src/orphan.ts"]],
    ["src/used.test.ts", ["src/used.ts", "src/internal/test/fixture.ts"]],
    ["src/orphan.test.ts", ["src/orphan.ts"]],
    ["src/chained.test.ts", ["src/orphan.test.ts"]],
    ["src/internal/test/fixture.ts", []],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    [...imports.keys(), "src/used.ts", "src/tool.ts", "src/orphan.ts", "src/internal/test/idle.ts"],
    imports,
  );
  assert.deepEqual(result.deleted, ["src/orphan.ts"]);
  assert.deepEqual(result.leaving, [
    "src/executable/run.test.ts",
    "src/orphan.test.ts",
    "src/chained.test.ts",
  ]);
  assert.deepEqual(result.held, []);
});

test("never lets a test keep a file alive", () => {
  const imports = new Map<string, string[]>([
    ["src/index.ts", []],
    ["src/helper.test.ts", ["src/helper.ts"]],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(["src/index.ts", "src/helper.ts", "src/helper.test.ts"], imports);
  assert.deepEqual(result.deleted, ["src/helper.ts"]);
  assert.deepEqual(result.leaving, ["src/helper.test.ts"]);
});

test("keeps what a kept fixture imports, so the fixture still compiles", () => {
  const imports = new Map<string, string[]>([
    ["src/index.ts", []],
    ["src/internal/test/stale.ts", ["src/old.ts"]],
    ["src/old.ts", ["src/older.ts"]],
    ["src/old.test.ts", ["src/old.ts"]],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    ["src/index.ts", "src/internal/test/stale.ts", "src/old.ts", "src/older.ts", "src/old.test.ts", "src/gone.ts"],
    imports,
  );
  assert.deepEqual(result.deleted, ["src/gone.ts"]);
  assert.deepEqual(result.leaving, []);
  assert.deepEqual(result.held, ["src/old.ts", "src/older.ts"]);
});
