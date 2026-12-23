import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFfmpegFailure } from "./createFfmpegFailure";

describe("createFfmpegFailure", () => {
  const progress: string[] = Array.from(
    { length: 40 },
    (_: unknown, index: number): string => `[info] line ${index}`,
  );

  test("shows the lines from the first error, however far from the end it stands", () => {
    for (const cause of [
      "[error] Error opening input file nofile.mp4.",
      "[in#0 @ 0000024d73f30800] [error] No such file or directory",
      "[fatal] Error opening input files",
    ]) {
      const log: string = ["[info] start", cause, ...progress].join("\n");
      const failure = createFfmpegFailure("ffmpeg", 1, log, false);
      const [title, ...lines]: string[] = failure.message.split("\n");
      assert.equal(title, "FFmpeg ffmpeg exited with 1:");
      assert.deepEqual(lines, [cause, ...progress.slice(0, 19)]);
      assert.equal(failure.log, log);
    }
  });

  test("shows the last lines without a marked error and tells of a dropped start", () => {
    const failure = createFfmpegFailure(
      "ffmpeg",
      null,
      `${progress.join("\n")}\n`,
      true,
    );
    assert.deepEqual(failure.message.split("\n"), [
      "FFmpeg ffmpeg exited with null:",
      ...progress.slice(-20),
      "(the start of its log was dropped)",
    ]);
  });
});
