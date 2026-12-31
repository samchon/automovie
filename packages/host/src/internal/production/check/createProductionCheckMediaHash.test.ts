import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "vitest";

import { createProductionCheckMediaHash } from "./createProductionCheckMediaHash";

describe("createProductionCheckMediaHash", () => {
  test("hashes a media file and rereads it once its identity changes", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const file: string = path.join(root, "film.mp4");
      await fs.writeFile(file, "first");
      const hash: (file: string) => Promise<string> = createProductionCheckMediaHash();
      assert.equal(await hash(file), sha256("first"));
      assert.equal(await hash(file), sha256("first"));
      // A rewrite of the same size still changes the modification time.
      await fs.writeFile(file, "other");
      const later: Date = new Date(Date.now() + 5000);
      await fs.utimes(file, later, later);
      assert.equal(await hash(file), sha256("other"));
    });
  });

  test("keeps separate digests per file and per verification", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await fs.writeFile(path.join(root, "a.mp4"), "a");
      await fs.writeFile(path.join(root, "b.mp4"), "b");
      const hash: (file: string) => Promise<string> = createProductionCheckMediaHash();
      assert.equal(await hash(path.join(root, "a.mp4")), sha256("a"));
      assert.equal(await hash(path.join(root, "b.mp4")), sha256("b"));
      assert.equal(await createProductionCheckMediaHash()(path.join(root, "a.mp4")), sha256("a"));
    });
  });

  test("refuses a path that is no regular file before reading it", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await assert.rejects(createProductionCheckMediaHash()(root), { code: "EISDIR" });
    });
  });

  test("refuses a missing file", async () => {
    await withRoot(async (root: string): Promise<void> => {
      await assert.rejects(createProductionCheckMediaHash()(path.join(root, "absent.mp4")), {
        code: "ENOENT",
      });
    });
  });
});

function sha256(text: string): string {
  return createHash("sha256").update(text).digest("hex");
}

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-media-hash-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
