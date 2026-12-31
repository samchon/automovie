import assert from "node:assert/strict";
import { test } from "vitest";

import type { IFfmpegPipeLog } from "./IFfmpegPipeLog";
import { createFfmpegPipeLog } from "./createFfmpegPipeLog";

test("keeps the last 65,536 characters of a log, however it arrives", (): void => {
  // "final diagnostic" has 16 characters.
  const kept: string = "x".repeat(65_520) + "final diagnostic";
  const block: string = "x".repeat(4096);
  for (const chunks of [
    ["x".repeat(1024 * 1024) + "final diagnostic"],
    [...Array.from({ length: 256 }, (): string => block), "final diagnostic"],
  ]) {
    const log: IFfmpegPipeLog = createFfmpegPipeLog();
    for (const chunk of chunks) log.push(chunk);
    assert.ok(log.truncated());
    const suffix: string = log.finish();
    assert.ok(suffix === kept, `${suffix.length} characters kept`);
  }
});

test("drops a split surrogate at the start of the retained window and keeps a trailing line", (): void => {
  const log: IFfmpegPipeLog = createFfmpegPipeLog();
  log.push("x".repeat(65535) + "\u{1f600}" + "y".repeat(65535));
  const suffix: string = log.finish();
  assert.equal(suffix.length, 65535);
  assert.equal(suffix, "y".repeat(65535));
  assert.equal(/^[\uDC00-\uDFFF]/u.test(suffix), false);
});
