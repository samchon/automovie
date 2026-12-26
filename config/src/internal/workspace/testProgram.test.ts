import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { workspaceEntries } from "../bundle/workspaceEntries";
import type { IWorkspaceMember } from "./IWorkspaceMember";
import { findWorkspaceRoot } from "./findWorkspaceRoot";
import { readWorkspaceMembers } from "./readWorkspaceMembers";

interface ITestProgram {
  include: string[];
  exclude: string[];
}

function checks(program: ITestProgram, entry: string): boolean {
  function matches(pattern: string): boolean {
    return minimatch(entry, pattern) || minimatch(entry, `${pattern}/**`);
  }
  return program.include.some(matches) && !program.exclude.some(matches);
}

test("the test program type-checks entries only outside excluded folders and globs", (): void => {
  const program: ITestProgram = {
    include: ["../packages/*/src/**/*.ts", "src"],
    exclude: ["../packages/*/src/private/**", "src/executable"],
  };
  assert.equal(checks(program, "../packages/film/src/index.ts"), true);
  assert.equal(checks(program, "../packages/film/src/private/index.ts"), false);
  assert.equal(checks(program, "src/executable/run.ts"), false);
  assert.equal(checks(program, "src/executable.test.ts"), true);
});

test("the test program type-checks every entry that a package publishes", (): void => {
  const root: string = findWorkspaceRoot(process.cwd());
  const folder: string = path.join(root, "test");
  const program: ITestProgram = JSON.parse(
    fs.readFileSync(path.join(folder, "tsconfig.json"), "utf8"),
  );
  const published: string[] = readWorkspaceMembers(root)
    .filter((member: IWorkspaceMember): boolean => !member.private)
    .map((member: IWorkspaceMember): string => path.join(root, member.folder));
  const missing: string[] = published
    .flatMap((home: string): string[] =>
      workspaceEntries(home).filter((entry: string): boolean => entry.startsWith(home + path.sep)))
    .map((entry: string): string => path.relative(folder, entry).replaceAll("\\", "/"))
    .filter((entry: string): boolean => !checks(program, entry));
  assert.ok(published.length > 0);
  assert.deepEqual(missing, []);
});
