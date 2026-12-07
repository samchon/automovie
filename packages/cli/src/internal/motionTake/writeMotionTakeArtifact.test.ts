import assert from "node:assert/strict";
import * as fs from "node:fs/promises";
import * as os from "node:os";
import * as path from "node:path";
import { describe, test } from "node:test";

import { writeMotionTakeArtifact } from "./writeMotionTakeArtifact";

describe("writeMotionTakeArtifact", () => {
  test("publishes two-space JSON with a final newline and leaves no staging folder", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const destination: string = path.join(root, "take.json");
      await writeMotionTakeArtifact(destination, { anchor: { sourceSeconds: 1.5 } });
      assert.equal(
        await fs.readFile(destination, "utf8"),
        '{\n  "anchor": {\n    "sourceSeconds": 1.5\n  }\n}\n',
      );
      assert.deepEqual(await fs.readdir(root), ["take.json"]);
    });
  });

  test("refuses to replace an existing entry and keeps its content", async () => {
    await withRoot(async (root: string): Promise<void> => {
      const destination: string = path.join(root, "take.json");
      await fs.writeFile(destination, "first");
      await assert.rejects(writeMotionTakeArtifact(destination, {}), { code: "EEXIST" });
      assert.equal(await fs.readFile(destination, "utf8"), "first");
      assert.deepEqual(await fs.readdir(root), ["take.json"]);
    });
  });
});

async function withRoot(run: (root: string) => Promise<void>): Promise<void> {
  const root: string = await fs.mkdtemp(path.join(os.tmpdir(), "automovie-take-write-"));
  try {
    await run(root);
  } finally {
    await fs.rm(root, { recursive: true });
  }
}
