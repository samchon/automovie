import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "vitest";

import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import { commitPageArchive } from "./commitPageArchive";
import { pageArchiveFailureStatus } from "./pageArchiveFailureStatus";

const hash: string = "a".repeat(64);
const identity: string = `sha256:${hash}`;
const replacement: Buffer = createSkinArchiveFixture(identity, 8);
const damaged: Buffer = Buffer.from(replacement);
damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;

for (const [name, bytes, length] of [
  ["length", replacement, replacement.length + 1],
  ["producer", createSkinArchiveFixture(identity, 8, undefined, { producer: "cloth" })],
  ["identity", createSkinArchiveFixture(`sha256:${"b".repeat(64)}`)],
  ["trailer", damaged],
  ["header", Buffer.alloc(64)],
] as const)
  test(`refuses invalid PUT ${name} and preserves the accepted bytes`, async () => {
    const prior: Buffer = createSkinArchiveFixture(identity);
    let accepted: Buffer = prior;
    await assert.rejects(
      commitPageArchive(
        "skin",
        () => Readable.from([bytes]),
        bytes.length,
        length ?? bytes.length,
        identity,
        async (): Promise<void> => {
          accepted = bytes;
        },
      ),
      (error: unknown): boolean => {
        assert.equal(pageArchiveFailureStatus("POST", error), 500);
        assert.equal(pageArchiveFailureStatus("PUT", error), 400);
        return true;
      },
    );
    assert.equal(accepted, prior);
  });

test("I/O errors stay internal and leave the accepted archive intact", async () => {
  const prior: Buffer = createSkinArchiveFixture(identity);
  let accepted: Buffer = prior;
  const failure: Error = Object.assign(new Error("read failed"), { code: "EIO" });
  await assert.rejects(
    commitPageArchive(
      "skin",
      (): never => {
        throw failure;
      },
      replacement.length,
      replacement.length,
      identity,
      async (): Promise<void> => {
        accepted = replacement;
      },
    ),
    failure,
  );
  assert.equal(pageArchiveFailureStatus("PUT", failure), 500);
  assert.equal(accepted, prior);
});

test("propagates a denied archive rename after verification without retry", async () => {
  const denial: Error = Object.assign(new Error("rename denied"), { code: "EPERM" });
  let attempts: number = 0;
  await assert.rejects(
    commitPageArchive(
      "skin",
      () => Readable.from([replacement]),
      replacement.length,
      replacement.length,
      identity,
      async (): Promise<void> => {
        ++attempts;
        throw denial;
      },
    ),
    denial,
  );
  assert.equal(attempts, 1);
  assert.equal(pageArchiveFailureStatus("PUT", denial), 500);
  assert.equal(pageArchiveFailureStatus("POST", denial), 500);
});

test("a verified replacement publishes exactly once", async () => {
  let writes: number = 0;
  await commitPageArchive(
    "skin",
    () => Readable.from([replacement]),
    replacement.length,
    replacement.length,
    identity,
    async (): Promise<void> => {
      ++writes;
    },
  );
  assert.equal(writes, 1);
});
