import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { SOURCE_ENDINGS } from "./SOURCE_ENDINGS";
import { classifySource } from "./classifySource";

test("knows a suite by every ending TypeScript compiles, and a fixture and a tool by their folder", (): void => {
  for (const ending of SOURCE_ENDINGS) {
    assert.equal(classifySource(`src/play.test.${ending}`), "test");
    assert.equal(classifySource(`src/play.integration.test.${ending}`), "test");
    assert.equal(classifySource(`src/internal/test/box.test.${ending}`), "test");
    assert.equal(classifySource(`src/internal/test/box.${ending}`), "fixture");
    assert.equal(classifySource(`src/executable/run.${ending}`), "tool");
    assert.equal(classifySource(`src/play.${ending}`), "source");
  }
  assert.equal(classifySource("lib/play.test.d.mts"), "test");
  assert.equal(classifySource("lib/internal/test/box.d.ts"), "fixture");
  assert.equal(classifySource("src/latest.ts"), "source");
  assert.equal(classifySource("src/shape/executable/run.ts"), "source");
});

test("the build leaves out and the test program checks each suite and fixture the tools know", (): void => {
  function read(file: string): { include: string[]; exclude: string[] } {
    return JSON.parse(fs.readFileSync(path.join(__dirname, "../../../..", file), "utf8"));
  }
  const build: string[] = read("config/tsconfig.json").exclude;
  const checked: string[] = read("test/tsconfig.json").include;
  // Every member whose suites are checked is checked with all endings.
  const suites: string = "/src/**/*.test.";
  const members: Set<string> = new Set(
    ["../config", "../packages/*", ...checked
      .filter((pattern: string): boolean => pattern.includes(suites))
      .map((pattern: string): string => pattern.split(suites)[0]!)],
  );
  for (const member of members)
    for (const ending of SOURCE_ENDINGS)
      assert.ok(checked.includes(member + suites + ending), `the test program misses ${member}${suites}${ending}`);
  for (const ending of SOURCE_ENDINGS)
    for (
      const pattern of
      [`src/**/*.test.${ending}`, `src/internal/test/**/*.${ending}`]
    ) {
      assert.ok(build.includes(`../packages/*/${pattern}`), `the build compiles ${pattern}`);
      assert.ok(checked.includes(`../packages/*/${pattern}`), `the test program misses ${pattern}`);
    }
});
