import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { createPageArchiveQueue } from "./createPageArchiveQueue";

describe("createPageArchiveQueue", (): void => {
  test("keeps recovery behind a queued hit and shares only the latest run", async (): Promise<void> => {
    const enqueue = createPageArchiveQueue<number, number>();
    const order: number[] = [];
    let calls: number = 0;
    const begin = (): number => ++calls;
    let bytes: number = 0;
    let release!: () => void;
    const blocked: Promise<void> = new Promise((resolve) => {
      release = resolve;
    });
    const first = enqueue("other", false, begin, async (number) => {
      order.push(number);
      await blocked;
      return 1;
    });
    const hit = enqueue("file", false, begin, async (number) => {
      order.push(number);
      return bytes;
    });
    const repair = async (number: number): Promise<number> => {
      order.push(number);
      return (bytes = 120);
    };
    assert.equal(enqueue("file", false, begin, repair), hit);
    bytes = 64;
    const recovery = enqueue("file", true, begin, repair);
    assert.notEqual(recovery.progress, hit.progress);
    assert.equal(enqueue("file", true, begin, repair), recovery);
    await Promise.resolve();
    assert.deepEqual(order, [1]);
    release();
    assert.equal(await first.promise, 1);
    assert.equal(await hit.promise, 64);
    assert.equal(enqueue("file", false, begin, repair), recovery);
    assert.equal(await recovery.promise, 120);
    assert.equal(bytes, 120);
    assert.equal(calls, 3);
    assert.deepEqual(order, [1, 2, 3]);
  });

  test("allows another preparation after a shared rejection", async (): Promise<void> => {
    const enqueue = createPageArchiveQueue<number, number>();
    const error: Error = new Error("Preparation failed");
    const failed = enqueue("file", true, () => 1, async () => {
      throw error;
    });
    const another = enqueue("other", false, () => 2, async (id) => id);
    await assert.rejects(failed.promise, error);
    const retry = enqueue("file", false, () => 3, async (id) => id);
    assert.equal(await another.promise, 2);
    assert.equal(await retry.promise, 3);
  });
});
