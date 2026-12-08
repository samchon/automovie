import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFfmpegPipe } from "./IFfmpegPipe";
import { openFfmpegPipe } from "./openFfmpegPipe";

const NODE: string = process.execPath;

describe("openFfmpegPipe", (): void => {
  test("streams binary chunks to stdin and resolves with stderr on status 0", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      'const chunks = []; process.stdin.on("data", (c) => chunks.push(c)); process.stdin.on("end", () => { process.stderr.write("bytes:" + Buffer.concat(chunks).length); });',
    ]);
    await pipe.write(new Uint8Array([1, 2, 3, 4]));
    await pipe.write(new Uint8Array([5, 6, 7]));
    const log: string = await pipe.finish();
    assert.equal(log, "bytes:7");
  });

  test("rejects with exit status and stderr tail when the child fails", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      'process.stderr.write("fatal error\\n"); process.exit(2);',
    ]);
    await assert.rejects(pipe.finish(), /exited with 2:\nfatal error/u);
  });

  test("aborts a long-running child cleanly without hanging or rejecting", async (): Promise<void> => {
    const pipe: IFfmpegPipe = openFfmpegPipe(NODE, [
      "-e",
      "process.stdin.resume(); setInterval(() => {}, 1000);",
    ]);
    await pipe.write(new Uint8Array([9, 8, 7]));
    await pipe.abort();
  });
});
