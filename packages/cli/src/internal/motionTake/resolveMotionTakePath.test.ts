import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { resolveMotionTakePath } from "./resolveMotionTakePath";

describe("resolveMotionTakePath", () => {
  test("reads an existing file by its canonical path and creates beside a canonical folder", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.mkdir(path.join(root, "takes"));
      await fs.writeFile(path.join(root, "takes", "a.json"), "{}");
      assert.equal(
        await resolveMotionTakePath(root, "takes/a.json", "read"),
        path.join(root, "takes", "a.json"),
      );
      assert.equal(
        await resolveMotionTakePath(root, "takes/new.json", "create"),
        path.join(root, "takes", "new.json"),
      );
    });
  });

  test("refuses a missing file or folder with the reference it was given", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await assert.rejects(
        resolveMotionTakePath(root, "takes/a.json", "read"),
        /^Error: Motion take path is unavailable: takes\/a\.json$/u,
      );
      await assert.rejects(
        resolveMotionTakePath(root, "missing/new.json", "create"),
        /Motion take path is unavailable: missing\/new\.json/u,
      );
    });
  });

  test("refuses a reference that leaves the production, including through a link", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const production: string = path.join(root, "production");
      await fs.mkdir(production);
      await fs.writeFile(path.join(root, "outside.json"), "{}");
      await assert.rejects(
        resolveMotionTakePath(production, "../outside.json", "read"),
        /escapes the production: \.\.\/outside\.json/u,
      );
      await assert.rejects(
        resolveMotionTakePath(production, "../new.json", "create"),
        /escapes the production/u,
      );
      await fs.symlink(root, path.join(production, "up"), "junction");
      await assert.rejects(
        resolveMotionTakePath(production, "up/outside.json", "read"),
        /escapes the production/u,
      );
    });
  });

  test("admits a name that merely starts with two dots", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "..take.json"), "{}");
      assert.equal(
        await resolveMotionTakePath(root, "..take.json", "read"),
        path.join(root, "..take.json"),
      );
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.realpath(
    await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-path-")),
  );
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
}
