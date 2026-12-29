import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { readMotionTakeInstalledLock } from "./readMotionTakeInstalledLock";

describe("readMotionTakeInstalledLock", () => {
  test("hashes the lock beside the nearest workspace manifest above the production", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const production: string = path.join(root, "shorts", "rain");
      await fs.mkdir(production, { recursive: true });
      await fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "packages: []\n");
      await fs.writeFile(path.join(root, "pnpm-lock.yaml"), "lockfileVersion: '9.0'\n");
      assert.equal(
        await readMotionTakeInstalledLock(production),
        createHash("sha256").update("lockfileVersion: '9.0'\n").digest("hex"),
      );
    });
  });

  test("stops at the nearest workspace even when it has no lock", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const inner: string = path.join(root, "inner");
      await fs.mkdir(inner);
      await fs.writeFile(path.join(root, "pnpm-lock.yaml"), "outer\n");
      await fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "");
      await fs.writeFile(path.join(inner, "pnpm-workspace.yaml"), "");
      assert.equal(await readMotionTakeInstalledLock(inner), undefined);
    });
  });

  // A record names the lock of pnpm, so the hash of another lockfile would be false there.
  test.each([
    ["package-lock.json", '{"lockfileVersion":3}\n'],
    ["yarn.lock", "# yarn lockfile v1\n"],
    ["bun.lock", '{"lockfileVersion":1}\n'],
  ] as const)(
    "gives nothing for %s, in the production or above it",
    async (lockfile: string, contents: string) => {
      await withRoot(async (root: string): Promise<void> => {
        const production: string = path.join(root, "shorts", "rain");
        await fs.mkdir(production, { recursive: true });
        await fs.writeFile(path.join(root, "shorts", lockfile), contents);
        assert.equal(await readMotionTakeInstalledLock(production), undefined);
        await fs.writeFile(path.join(production, lockfile), contents);
        assert.equal(await readMotionTakeInstalledLock(production), undefined);
      });
    },
  );

  test("takes the workspace lock over a stray one nearer to the production", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const production: string = path.join(root, "rain");
      await fs.mkdir(production);
      await fs.writeFile(path.join(root, "pnpm-workspace.yaml"), "");
      await fs.writeFile(path.join(root, "pnpm-lock.yaml"), "workspace\n");
      await fs.writeFile(path.join(root, "yarn.lock"), "conflicting\n");
      await fs.writeFile(path.join(root, "package-lock.json"), "{}\n");
      await fs.writeFile(path.join(production, "package-lock.json"), "stray\n");
      assert.equal(
        await readMotionTakeInstalledLock(production),
        createHash("sha256").update("workspace\n").digest("hex"),
      );
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-lock-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
