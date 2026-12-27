import assert from "node:assert/strict";
import streamed from "node:fs";
import * as fs from "node:fs/promises";
import { syncBuiltinESMExports } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { test, vi } from "vitest";

import type { InstalledFileHash } from "./InstalledFileHash";
import { createInstalledFileHash } from "./createInstalledFileHash";
import { hashPresent } from "./hashPresent";
import { hashText } from "./hashText";

test("reads a present file once while it stays the same and tells why a missing one has no digest", async () => {
  const folder: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-file-hash-"));
  const now: number = Date.now();
  // The file was written longer ago than its times may be off.
  vi.spyOn(Date, "now").mockImplementation((): number => now + 10_000);
  const streams = vi.spyOn(streamed, "createReadStream");
  syncBuiltinESMExports();
  try {
    const file: string = path.join(folder, "film.mp4");
    const hash: InstalledFileHash = createInstalledFileHash();
    await assert.rejects(hashPresent(hash, file), { code: "ENOENT" });
    await fs.writeFile(file, "one");
    streams.mockClear();
    assert.equal(await hashPresent(hash, file), hashText("one"));
    assert.equal(await hashPresent(hash, file), hashText("one"));
    assert.equal(streams.mock.calls.length, 1);
  } finally {
    vi.restoreAllMocks();
    syncBuiltinESMExports();
    await fs.rm(folder, { recursive: true });
  }
});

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
