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

test("propagates leaving dependents linearly in reverse order without rescanning", () => {
  function measure(length: number): { result: IUnusedFiles; probes: number } {
    const entries: [string, string[]][] = [
      ["src/index.ts", []],
      ["src/orphan.ts", []],
    ];
    const chain: string[] = [];
    for (let i: number = length - 1; i >= 0; --i) {
      const file: string = `src/chain-${i}.test.ts`;
      chain.push(file);
      entries.push([file, [i === 0 ? "src/orphan.ts" : `src/chain-${i - 1}.test.ts`]]);
    }
    const base: Map<string, string[]> = new Map(entries);
    let probes: number = 0;
    const counting: ReadonlyMap<string, readonly string[]> = new Proxy(base, {
      get(target: Map<string, string[]>, prop: PropertyKey): unknown {
        if (prop === "get")
          return (key: string): string[] | undefined => {
            ++probes;
            return target.get(key);
          };
        const value: unknown = Reflect.get(target, prop, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const files: string[] = ["src/index.ts", "src/orphan.ts", ...chain];
    return { result: classifyUnusedFiles(files, counting), probes };
  }
  const small = measure(20);
  const large = measure(40);
  assert.deepEqual(small.result.deleted, ["src/orphan.ts"]);
  assert.equal(small.result.leaving.length, 20);
  assert.equal(large.result.leaving.length, 40);
  assert.ok(small.probes <= 22, `expected <= 22 probes for N=20, got ${small.probes}`);
  assert.ok(large.probes <= 42, `expected <= 42 probes for N=40, got ${large.probes}`);
});
