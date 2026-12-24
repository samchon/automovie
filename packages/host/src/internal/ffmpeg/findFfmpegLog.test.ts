import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createFfmpegFailure } from "./createFfmpegFailure";
import { findFfmpegLog } from "./findFfmpegLog";

describe("findFfmpegLog", () => {
  test("finds the log under causes, aggregates and findings, and nothing elsewhere", () => {
    const failure: Error = createFfmpegFailure("ffmpeg", 1, "whole log", false);
    for (const wrapped of [
      failure,
      new Error("outer", { cause: failure }),
      new AggregateError([new Error("other"), failure]),
      [{ reason: "finding", value: failure }],
    ])
      assert.equal(findFfmpegLog(wrapped), "whole log");
    const loop: Error = new Error("loop");
    loop.cause = loop;
    for (const other of [loop, { log: "not an error" }, "text", null])
      assert.equal(findFfmpegLog(other), undefined);
  });
});
