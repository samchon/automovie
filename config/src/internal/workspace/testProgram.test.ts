import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { workspaceEntries } from "../bundle/workspaceEntries.ts";
import type { IWorkspaceMember } from "./IWorkspaceMember";
import { findWorkspaceRoot } from "./findWorkspaceRoot.ts";
import { readWorkspaceMembers } from "./readWorkspaceMembers.ts";

interface IProgram {
  include: string[];
  exclude: string[];
}

function read(file: string): IProgram {
  return JSON.parse(
    fs.readFileSync(path.join(findWorkspaceRoot(process.cwd()), file), "utf8"),
  );
}

function matches(patterns: readonly string[], entry: string): boolean {
  return patterns.some(
    (pattern: string): boolean => minimatch(entry, pattern) || minimatch(entry, `${pattern}/**`),
  );
}

/** The entries that a program leaves unchecked. */
function unchecked(program: IProgram, entries: readonly string[]): string[] {
  return entries.filter(
    (entry: string): boolean => !matches(program.include, entry) || matches(program.exclude, entry),
  );
}

/** The entries of the published packages, as the folder `test` names them. */
function publishedEntries(): string[] {
  const root: string = findWorkspaceRoot(process.cwd());
  return readWorkspaceMembers(root)
    .filter((member: IWorkspaceMember): boolean => !member.private)
    .map((member: IWorkspaceMember): string => path.join(root, member.folder))
    .flatMap((home: string): string[] =>
      workspaceEntries(home).filter((entry: string): boolean => entry.startsWith(home + path.sep)))
    .map((entry: string): string => path.relative(path.join(root, "test"), entry).replaceAll("\\", "/"));
}

/** One file of each kind that only the test program compiles. */
const SUITES: readonly string[] = [
  "../packages/film/src/camera/fit.test.ts",
  "../packages/film/src/camera/fit.test.tsx",
  "../packages/film/src/camera/fit.test.mts",
  "../packages/film/src/camera/fit.test.cts",
  "../packages/film/src/internal/test/camera/box.ts",
  "../packages/film/src/internal/test/camera/box.tsx",
  "../packages/film/src/internal/test/camera/box.mts",
  "../packages/film/src/internal/test/camera/box.cts",
];

test("the test program type-checks entries only outside excluded folders and globs", (): void => {
  const program: IProgram = {
    include: ["../packages/*/src/**/*.ts", "src"],
    exclude: ["../packages/*/src/private/**", "src/executable"],
  };
  assert.deepEqual(
    unchecked(program, [
      "../packages/film/src/index.ts",
      "../packages/film/src/private/index.ts",
      "src/executable/run.ts",
      "src/executable.test.ts",
      "../website/src/index.ts",
    ]),
    [
      "../packages/film/src/private/index.ts",
      "src/executable/run.ts",
      "../website/src/index.ts",
    ],
  );
});

test("the test program type-checks every entry that a package publishes", (): void => {
  const entries: string[] = publishedEntries();
  assert.ok(entries.length > 0);
  const program: IProgram = read("test/tsconfig.json");
  assert.deepEqual(unchecked(program, entries), []);
  // An entry that the program loses, by a missing pattern or an exclusion, is named.
  const exact: string = entries[0]!;
  assert.deepEqual(
    unchecked({ ...program, include: entries.slice(1) }, entries),
    [exact],
  );
  assert.deepEqual(
    unchecked({ ...program, exclude: [path.posix.dirname(exact)] }, entries),
    [exact],
  );
});

test("the test program includes package sources even when no entry or suite imports them", (): void => {
  const root: string = findWorkspaceRoot(process.cwd());
  const folders: string[] = readWorkspaceMembers(root)
    .filter((member: IWorkspaceMember): boolean => member.folder.startsWith("packages/"))
    .map((member: IWorkspaceMember): string => member.folder);
  assert.ok(folders.length > 0);
  const sources: string[] = [...folders, "config"].flatMap((folder: string): string[] =>
    ["ts", "tsx", "mts", "cts"].map((extension: string): string =>
      `../${folder}/src/internal/nested/unreferenced.${extension}`,
    ),
  );
  assert.deepEqual(unchecked(read("test/tsconfig.json"), sources), []);
});

test("the build leaves out every suite and fixture, and the test program type-checks them", (): void => {
  const build: string[] = read("packages/film/tsconfig.json").exclude.map(
    (pattern: string): string => `../packages/film/${pattern}`,
  );
  assert.deepEqual(
    SUITES.filter((file: string): boolean => !matches(build, file)),
    [],
  );
  assert.equal(matches(build, "../packages/film/src/camera/fit.ts"), false);
  assert.deepEqual(
    unchecked(read("test/tsconfig.json"), [
      ...SUITES,
      "../config/src/bundle/createRolldownConfig.ts",
      "../packages/film/rolldown.config.ts",
      "../config/src/internal/ledger/StepRunner.ts",
      "../config/src/internal/ledger/forgetModules.ts",
      "../config/src/lint/rules.test.ts",
      "../config/src/lint/rules.test.tsx",
      "../config/src/lint/rules.test.mts",
      "../config/src/lint/rules.test.cts",
      "../packages/human/src/executable/capture/shoot.ts",
      "../packages/film/scripts/build.ts",
      "../packages/film/scripts/nested/build.ts",
      "../scripts/build.ts",
      "src/benchmarks/motion/run.ts",
    ]),
    [],
  );
});
