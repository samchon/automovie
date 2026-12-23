import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { test } from "vitest";

import { createSkinArchiveFixture } from "../test/skin/createSkinArchiveFixture";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import { commitPageArchive } from "./commitPageArchive";
import { pageArchiveFailureStatus } from "./pageArchiveFailureStatus";

const hash: string = "a".repeat(64);
const identity: string = `sha256:${hash}`;
const replacement: Buffer = createSkinArchiveFixture(identity, 8);
const damaged: Buffer = Buffer.from(replacement);
damaged[damaged.length - 1] = damaged[damaged.length - 1]! ^ 1;

for (const [name, bytes, length] of [
  ["length", replacement, replacement.length + 1],
  ["version", createSkinArchiveFixture(identity, 8, "2")],
  ["identity", createSkinArchiveFixture(`sha256:${"b".repeat(64)}`)],
  ["trailer", damaged],
  ["header", Buffer.alloc(64)],
] as const)
  test(`refuses invalid PUT ${name} and preserves the accepted bytes`, async () => {
    const prior: Buffer = createSkinArchiveFixture(identity);
    let accepted: Buffer = prior;
    await assert.rejects(
      commitPageArchive(
  HUMAN_SKIN_PRODUCER,
        () => Readable.from([bytes]),
        bytes.length,
        length ?? bytes.length,
        `v1/${hash}`,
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
  HUMAN_SKIN_PRODUCER,
      (): never => {
        throw failure;
      },
      replacement.length,
      replacement.length,
      `v1/${hash}`,
      async (): Promise<void> => {
        accepted = replacement;
      },
    ),
    failure,
  );
  assert.equal(pageArchiveFailureStatus("PUT", failure), 500);
  assert.equal(accepted, prior);
});

test("a verified replacement publishes exactly once", async () => {
  let writes: number = 0;
  await commitPageArchive(
  HUMAN_SKIN_PRODUCER,
    () => Readable.from([replacement]),
    replacement.length,
    replacement.length,
    `v1/${hash}`,
    async (): Promise<void> => {
      ++writes;
    },
  );
  assert.equal(writes, 1);
});
