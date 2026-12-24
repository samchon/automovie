import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "vitest";

import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import type { IPageArchiveProducer } from "./IPageArchiveProducer";
import { resolvePageArchiveProducer } from "./resolvePageArchiveProducer";
import { verifyPageArchive } from "./verifyPageArchive";

const hash: string = "a".repeat(64);
const archive: Buffer = createSkinArchiveFixture(`sha256:${hash}`);

function check(
  bytes: Buffer,
  reported: number = bytes.length,
  producer: IPageArchiveProducer = HUMAN_SKIN_PRODUCER,
): Promise<void> {
  return verifyPageArchive(
    producer,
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

test("holds a signed producer to its own name and asks it for no skin", async () => {
  const cloth: IPageArchiveProducer = resolvePageArchiveProducer("cloth")!;
  const signed = (producer: string): Buffer =>
    createSkinArchiveFixture(`sha256:${hash}`, 7, "1", undefined, { producer });
  await check(signed("cloth"), undefined, cloth);
  await assert.rejects(check(signed("rope"), undefined, cloth), /producer/u);
  await assert.rejects(check(archive, undefined, cloth), /producer/u);
  await assert.rejects(check(signed("cloth")), /metadata: skin/u);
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
    return verifyPageArchive(
      HUMAN_SKIN_PRODUCER,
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
