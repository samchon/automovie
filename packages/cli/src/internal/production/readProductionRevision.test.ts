import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { readProductionRevision } from "./readProductionRevision";

describe("readProductionRevision", () => {
  test("is unrecorded outside a checkout and before the first commit", async () => {
    await withRoot(async (root: string): Promise<void> => {
      assert.equal(readProductionRevision(root), "unrecorded");
      git(root, "init", "-q");
      await fs.writeFile(path.join(root, "film.ts"), "");
      assert.equal(readProductionRevision(root), "unrecorded");
    });
  });

  test("names the commit, and marks changes to the production's own files only", async () => {
    await withRoot(async (root: string): Promise<void> => {
      git(root, "init", "-q");
      const production: string = path.join(root, "film");
      await fs.mkdir(production);
      await fs.writeFile(path.join(production, "film.ts"), "a");
      await fs.writeFile(path.join(root, "sibling.ts"), "a");
      git(root, "add", "-A");
      git(root, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "c");
      const commit: string = git(root, "rev-parse", "HEAD").trim();
      assert.match(commit, /^[0-9a-f]{40}$/u);
      assert.equal(readProductionRevision(production), commit);

      // A change outside the production does not mark it.
      await fs.writeFile(path.join(root, "sibling.ts"), "b");
      assert.equal(readProductionRevision(production), commit);

      // An edit, a staged edit and an untracked file each mark it.
      await fs.writeFile(path.join(production, "film.ts"), "b");
      assert.equal(readProductionRevision(production), `${commit}+changes`);
      git(root, "add", "-A");
      assert.equal(readProductionRevision(production), `${commit}+changes`);
      git(root, "reset", "-q", "--hard");
      assert.equal(readProductionRevision(production), commit);
      await fs.writeFile(path.join(production, "new.ts"), "");
      assert.equal(readProductionRevision(production), `${commit}+changes`);
    });
  });
});

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, "-c", "core.autocrlf=false", ...args], { encoding: "utf8" });
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "automovie-revision-")));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
