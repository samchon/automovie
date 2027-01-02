import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { trimCacheFiles } from "./trimCacheFiles";

const files = [
  { file: "new", size: 3, at: 3 },
  { file: "old", size: 5, at: 1 },
  { file: "middle", size: 4, at: 2 },
];

describe("trimCacheFiles", (): void => {
  test("only explicit false keeps a busy file in the byte count", async () => {
    const visited: string[] = [];
    const kept = await trimCacheFiles([...files], 10, async (file) => {
      visited.push(file);
      return file === "old" ? false : undefined;
    });
    assert.deepEqual(visited, ["old", "middle"]);
    assert.equal(kept, 8);
  });

  for (const code of ["EBUSY", "EPERM", "EACCES", "ENOENT"])
    test(`accounts for ${code} when the oldest file cannot be removed`, async () => {
      const visited: string[] = [];
      const kept: number = await trimCacheFiles([...files], 10, async (file) => {
        visited.push(file);
        if (file === "old") throw Object.assign(new Error(code), { code });
      });
      assert.equal(kept, code === "ENOENT" ? 7 : 8);
      assert.deepEqual(visited, code === "ENOENT" ? ["old"] : ["old", "middle"]);
    });

  test("respects the limit and propagates unexpected errors", async () => {
    const error: Error = Object.assign(new Error("read failed"), { code: "EIO" });
    const remove = async (): Promise<void> => {
      throw error;
    };
    assert.equal(await trimCacheFiles([...files], 12, remove), 12);
    await assert.rejects(trimCacheFiles([...files], 10, remove), error);
  });
});
