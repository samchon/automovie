import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { sameReviewFile } from "./sameReviewFile";

describe("sameReviewFile", () => {
  test("accepts identical text without touching the file system", async () => {
    const missing: string = path.join(os.tmpdir(), "automovie-missing-" + process.pid);
    assert.equal(await sameReviewFile(missing, missing), true);
  });

  test("resolves two spellings of one existing file and refuses a different or missing file", async () => {
    const root: string = await fs.realpath(
      await fs.mkdtemp(path.join(os.tmpdir(), "automovie-review-")),
    );
    try {
      const file: string = path.join(root, "film.mp4");
      const other: string = path.join(root, "other.mp4");
      await fs.writeFile(file, "a");
      await fs.writeFile(other, "b");
      assert.equal(await sameReviewFile(file, dotted(root, "film.mp4")), true);
      assert.equal(await sameReviewFile(file, other), false);
      const absent: string = path.join(root, "absent.mp4");
      assert.equal(await sameReviewFile(absent, dotted(root, "absent.mp4")), false);
      // A path under a file is ENOTDIR, which also reads as a different file.
      const under: string = path.join(file, "inner");
      assert.equal(await sameReviewFile(under, dotted(root, "film.mp4" + path.sep + "inner")), false);
    } finally {
      await fs.rm(root, { recursive: true });
    }
  });
});

/** The same path through a `.` segment, a spelling `path.join` would remove. */
function dotted(root: string, name: string): string {
  return root + path.sep + "." + path.sep + name;
}
