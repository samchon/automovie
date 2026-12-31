import assert from "node:assert/strict";
import fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

import { readMemberNames } from "./readMemberNames";

test("names each member of a workspace once, reading a folder that patterns match again only once", (): void => {
  const root: string = fs.mkdtempSync(path.join(os.tmpdir(), "automovie-members-"));
  try {
    for (const [folder, name] of [[".", "root"], ["packages/a", "a"]] as const) {
      fs.mkdirSync(path.join(root, folder), { recursive: true });
      fs.writeFileSync(path.join(root, folder, "package.json"), JSON.stringify({ name }));
    }
    const read = vi.spyOn(fs, "readFileSync");
    // The root is a member by itself and by a pattern, and the other member is matched twice.
    const names: ReadonlySet<string> = readMemberNames(root, [".", "packages/*", "packages/a"], "packages/own");
    const manifests: string[] = read.mock.calls
      .map(([file]): string => path.relative(root, String(file)).split(path.sep).join("/"));
    assert.deepEqual([...names].sort(), ["a", "root"]);
    assert.deepEqual(manifests.sort(), ["package.json", "packages/a/package.json"]);
  } finally {
    vi.restoreAllMocks();
    fs.rmSync(root, { recursive: true });
  }
});
