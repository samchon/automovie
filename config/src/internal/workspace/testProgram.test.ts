import { minimatch } from "minimatch";
import assert from "node:assert/strict";
import * as fs from "node:fs";
import * as path from "node:path";
import { test } from "vitest";

import { workspaceEntries } from "../bundle/workspaceEntries";
import type { IWorkspaceMember } from "./IWorkspaceMember";
import { findWorkspaceRoot } from "./findWorkspaceRoot";
import { readWorkspaceMembers } from "./readWorkspaceMembers";

test("the test program type-checks every entry that a package publishes", (): void => {
  const root: string = findWorkspaceRoot(process.cwd());
  const folder: string = path.join(root, "test");
  const { include }: { include: string[] } = JSON.parse(
    fs.readFileSync(path.join(folder, "tsconfig.json"), "utf8"),
  );
  const published: string[] = readWorkspaceMembers(root)
    .filter((member: IWorkspaceMember): boolean => !member.private)
    .map((member: IWorkspaceMember): string => path.join(root, member.folder));
  const missing: string[] = published
    .flatMap((home: string): string[] =>
      workspaceEntries(home).filter((entry: string): boolean => entry.startsWith(home + path.sep)))
    .map((entry: string): string => path.relative(folder, entry).replaceAll("\\", "/"))
    .filter((entry: string): boolean => !include.some((
      pattern: string,
    ): boolean => minimatch(entry, pattern)));
  assert.ok(published.length > 0);
  assert.deepEqual(missing, []);
});
