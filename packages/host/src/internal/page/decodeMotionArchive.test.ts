import assert from "node:assert/strict";
import { test } from "vitest";

import { decodeMotionArchive } from "./decodeMotionArchive";
import { encodeMotionArchive } from "./encodeMotionArchive";

test("only the matching complete motion job can replay its findings and exact track bytes", (): void => {
  const key: string = "a".repeat(64);
  const body: Buffer = Buffer.from('{"samples":[{"time":0}]}');
  const reason: string = "motion actor\n  root error actor reach #1 → move closer";
  const archive: Buffer = encodeMotionArchive(key, reason, body);
  const lines: string[] = [];
  function write(text: string): void {
    lines.push(text);
  }
  assert.equal(decodeMotionArchive("b".repeat(64), archive, write), undefined);
  for (const length of [0, 32, 36, archive.length - 1])
    assert.equal(decodeMotionArchive(key, archive.subarray(0, length), write), undefined);
  for (const offset of [0, 32, 36, archive.length - 1]) {
    const broken: Buffer = Buffer.from(archive);
    broken[offset] = broken[offset]! ^ 1;
    assert.equal(decodeMotionArchive(key, broken, write), undefined);
  }
  assert.deepEqual(decodeMotionArchive(key, encodeMotionArchive(key, "", body), write), body);
  assert.equal(lines.length, 0);
  const decoded: Buffer | undefined = decodeMotionArchive(key, archive, write);
  assert.ok(decoded);
  assert.deepEqual(decoded, body);
  assert.equal(decoded.buffer, archive.buffer);
  assert.deepEqual(lines, [reason]);
});
