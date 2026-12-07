import assert from "node:assert/strict";
import { test } from "node:test";

import type { IMp4Box } from "./IMp4Box";
import { readMp4SampleTiming } from "./readMp4SampleTiming";

function table(bytes: Buffer): IMp4Box {
  return { type: "stbl", start: 0, end: bytes.length };
}

test("MP4 sample timing finds presentation extrema independently of decoding order", () => {
  const bytes: Buffer = Buffer.from(
    "0000002073747473000000000000000200000002000000030000000100000005" +
    "00000028637474730100000000000003000000010000000400000001fffffffb0000000100000002",
    "hex",
  );
  assert.deepEqual(readMp4SampleTiming(bytes, table(bytes)), {
    count: 3,
    duration: 0,
    firstDts: 0,
    lastDts: 6,
    firstCts: -2,
    lastCts: 8,
  });
});

test("MP4 sample timing ignores empty runs and shares decode and presentation without offsets", () => {
  const bytes: Buffer = Buffer.from(
    "00000028737474730000000000000003000000020000000400000000ffffffff0000000100000004",
    "hex",
  );
  assert.deepEqual(readMp4SampleTiming(bytes, table(bytes)), {
    count: 3,
    duration: 4,
    firstDts: 0,
    lastDts: 8,
    firstCts: 0,
    lastCts: 8,
  });
});

test("MP4 sample timing refuses a run count beyond the timing box", () => {
  const bytes: Buffer = Buffer.from(
    "000000187374747300000000000000020000000200000004",
    "hex",
  );
  assert.throws(() => readMp4SampleTiming(bytes, table(bytes)), /stts box/u);
});
