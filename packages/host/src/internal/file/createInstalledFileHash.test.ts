import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { test } from "vitest";

import type { InstalledFileHash } from "./InstalledFileHash";
import { createInstalledFileHash } from "./createInstalledFileHash";
import { hashText } from "./hashText";

test("hashes a changed file again and gives null for what holds no bytes", async () => {
  const folder: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-file-hash-"));
  try {
    const file: string = path.join(folder, "part.js");
    const hash: InstalledFileHash = createInstalledFileHash();
    assert.equal(await hash(file), null);
    assert.equal(await hash(folder), null);
    await fs.writeFile(file, "one");
    assert.equal(await hash(file), hashText("one"));
    assert.equal(await hash(file), hashText("one"));
    await fs.writeFile(file, "two");
    assert.equal(await hash(file), hashText("two"));
  } finally {
    await fs.rm(folder, { recursive: true });
  }
});
