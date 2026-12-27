import assert from "node:assert/strict";
import { test } from "vitest";

import type { IUnusedFiles } from "./IUnusedFiles";
import { classifyUnusedFiles } from "./classifyUnusedFiles.ts";

test("an independent public subpath keeps its implementation without a root re-export", () => {
  const imports: Map<string, string[]> = new Map([
    ["src/index.ts", []],
    ["src/model.ts", ["src/internal/model.ts"]],
    ["src/film.ts", ["src/internal/film.ts"]],
    ["src/unused.ts", []],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    [...imports.keys(), "src/internal/model.ts", "src/internal/film.ts"],
    imports,
    ["src/index.ts", "src/model.ts", "src/film.ts"],
  );
  assert.deepEqual(result, { deleted: ["src/unused.ts"], leaving: [] });
});

test("keeps what the entry and executables reach and deletes the rest with its tests", () => {
  const imports: Map<string, string[]> = new Map([
    ["src/index.ts", ["src/used.ts"]],
    ["src/executable/run.ts", ["src/tool.ts"]],
    ["src/executable/run.test.ts", ["src/orphan.ts"]],
    ["src/used.test.ts", ["src/used.ts", "src/internal/test/fixture.ts"]],
    ["src/orphan.test.ts", ["src/orphan.ts"]],
    ["src/chained.test.ts", ["src/orphan.test.ts"]],
    ["src/internal/test/fixture.ts", []],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    [
      ...imports.keys(),
      "src/used.ts",
      "src/tool.ts",
      "src/orphan.ts",
      "src/internal/test/idle.ts",
    ],
    imports,
  );
  assert.deepEqual(result.deleted, ["src/orphan.ts"]);
  assert.deepEqual(result.leaving, [
    "src/executable/run.test.ts",
    "src/orphan.test.ts",
    "src/chained.test.ts",
  ]);
});

test("never lets a test keep a file alive", () => {
  const imports: Map<string, string[]> = new Map([
    ["src/index.ts", []],
    ["src/helper.test.ts", ["src/helper.ts"]],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    ["src/index.ts", "src/helper.ts", "src/helper.test.ts"],
    imports,
  );
  assert.deepEqual(result.deleted, ["src/helper.ts"]);
  assert.deepEqual(result.leaving, ["src/helper.test.ts"]);
});

test("keeps a suite of any ending that TypeScript compiles", () => {
  const files: string[] = [
    "src/index.ts",
    "src/a.test.ts",
    "src/b.test.tsx",
    "src/c.test.mts",
    "src/d.test.cts",
  ];
  const result: IUnusedFiles = classifyUnusedFiles(files, new Map());
  assert.deepEqual(result, { deleted: [], leaving: [] });
});

test("deletes a fixture that imports dead logic, with the tests that use it", () => {
  const imports: Map<string, string[]> = new Map([
    ["src/index.ts", []],
    ["src/internal/test/stale.ts", ["src/old.ts"]],
    ["src/internal/test/fresh.ts", []],
    ["src/old.ts", ["src/older.ts"]],
    [
      "src/uses.test.ts",
      ["src/internal/test/stale.ts", "src/internal/test/fresh.ts"],
    ],
  ]);
  const result: IUnusedFiles = classifyUnusedFiles(
    [...imports.keys(), "src/older.ts"],
    imports,
  );
  assert.deepEqual(result.deleted, ["src/old.ts", "src/older.ts"]);
  assert.deepEqual(result.leaving, [
    "src/internal/test/stale.ts",
    "src/uses.test.ts",
  ]);
});
