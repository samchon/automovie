import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFfmpegInput } from "./IFfmpegInput";
import { createFfmpegInput } from "./createFfmpegInput";

describe("createFfmpegInput", () => {
  test("lends each chunk until the reader asks for the next one", async () => {
    const input: IFfmpegInput = createFfmpegInput();
    const events: string[] = [];
    async function write(value: number): Promise<void> {
      await input.write(Uint8Array.of(value));
      events.push("returned " + value);
    }
    const written: Promise<void> = (async (): Promise<void> => {
      await write(1);
      await write(2);
      input.end();
    })();
    for await (const chunk of input) {
      // The writer may not use the bytes again while the reader holds them.
      await new Promise<void>((resolve: () => void): void => {
        setImmediate(resolve);
      });
      events.push("read " + chunk[0]);
    }
    await written;
    assert.deepEqual(events, ["read 1", "returned 1", "read 2", "returned 2"]);
  });

  test("refuses lent, queued and later chunks and a waiting reader with one failure", async () => {
    const failure: Error = new Error("The process ended");
    const input: IFfmpegInput = createFfmpegInput();
    const reader: AsyncIterator<Uint8Array> = input[Symbol.asyncIterator]();
    const lent: Promise<void> = input.write(Uint8Array.of(1));
    await reader.next();
    const queued: Promise<void> = input.write(Uint8Array.of(2));
    input.fail(failure);
    for (const refused of [lent, queued, input.write(Uint8Array.of(3)), reader.next()])
      await assert.rejects(refused, failure);

    const idle: IFfmpegInput = createFfmpegInput();
    const waiting: Promise<unknown> = idle[Symbol.asyncIterator]().next();
    idle.fail(failure);
    await assert.rejects(waiting, failure);
  });
});
