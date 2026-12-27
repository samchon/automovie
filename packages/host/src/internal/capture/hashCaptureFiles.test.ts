import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hashCaptureFiles } from "./hashCaptureFiles";

describe("hashCaptureFiles", (): void => {
  test("bounds open readers and retains deleted files in order", async () => {
    let open: number = 0;
    let peak: number = 0;
    const files = await hashCaptureFiles(["a", "b", "c"], async (name) => {
      peak = Math.max(peak, ++open);
      await Promise.resolve();
      --open;
      return name === "b" ? null : name + "!";
    });
    assert.deepEqual(files, [["a", "a!"], ["b", null], ["c", "c!"]]);
    assert.equal(peak, 1);
    assert.equal(open, 0);
  });

  test("starts no more reads after failure", async () => {
    const names: string[] = [];
    const error: Error = new Error("Access denied");
    await assert.rejects(hashCaptureFiles(["a", "b", "c"], async (name) => {
      names.push(name);
      if (name === "b") throw error;
      return name;
    }), error);
    assert.deepEqual(names, ["a", "b"]);
  });
});
