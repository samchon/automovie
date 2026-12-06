import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { hashMotionTakeFile } from "./hashMotionTakeFile";

describe("hashMotionTakeFile", () => {
  test("streams a file into its lowercase SHA-256 digest", async () => {
    const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-hash-"));
    try {
      // FIPS 180-2 test vectors: "abc" and the empty message.
      const cases: readonly [Buffer, string][] = [
        [Buffer.from("abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"],
        [Buffer.alloc(0), "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"],
        // One million "a": longer than one stream chunk.
        [Buffer.alloc(1_000_000, "a"), "cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0"],
      ];
      for (const [index, [bytes, digest]] of cases.entries()) {
        const file: string = path.join(root, index + ".bin");
        await fs.writeFile(file, bytes);
        assert.equal(await hashMotionTakeFile(file), digest);
      }
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });

  test("rejects a missing file", async () => {
    await assert.rejects(
      hashMotionTakeFile(path.join(os.tmpdir(), "automovie-take-missing-" + process.pid + ".bin")),
      { code: "ENOENT" },
    );
  });
});
