import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "vitest";

import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import { verifyHumanSkinArchive } from "./verifyHumanSkinArchive";

const hash: string = "a".repeat(64);
const archive: Buffer = createSkinArchiveFixture(`sha256:${hash}`);

function check(bytes: Buffer, reported: number = bytes.length): Promise<void> {
  return verifyHumanSkinArchive(
    () =>
      Readable.from([
        bytes.subarray(0, 3),
        bytes.subarray(3, -9),
        bytes.subarray(-9),
      ]),
    bytes.length,
    reported,
    `v1/${hash}`,
  );
}

test("accepts a matching archive across split prefix and trailer reads", async () => {
  await check(archive);
});

test("rejects a different skin despite a matching byte count", async () => {
  const other: Buffer = createSkinArchiveFixture(`sha256:${"b".repeat(64)}`);
  await assert.rejects(check(other), /identity/u);
});

test("rejects a different codec version", async () => {
  const other: Buffer = createSkinArchiveFixture(`sha256:${hash}`, 7, "2");
  await assert.rejects(check(other), /version/u);
});

test("rejects damaged payload bytes with the requested identity", async () => {
  const damaged: Buffer = Buffer.from(archive);
  damaged[damaged.length - 33] = 0;
  await assert.rejects(check(damaged), /trailer/u);
});

test("rejects a false byte count from the preparation child", async () => {
  await assert.rejects(check(archive, archive.length + 1), /length/u);
});

test("reads a fragmented header and refuses a truncated stream", async () => {
  const parts: Buffer[] = Array.from(archive, (byte: number): Buffer =>
    Buffer.from([byte]),
  );
  function verify(): Promise<void> {
    return verifyHumanSkinArchive(
      () => Readable.from(parts),
      archive.length,
      archive.length,
      `v1/${hash}`,
    );
  }
  await verify();
  parts.pop();
  await assert.rejects(verify(), /length/u);
});
