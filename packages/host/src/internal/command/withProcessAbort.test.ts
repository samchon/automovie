import assert from "node:assert/strict";
import { test } from "vitest";

import { withProcessAbort } from "./withProcessAbort";

test("a failure after the signal names the interruption and keeps what the operation threw", async (): Promise<void> => {
  const prior = process.rawListeners("SIGINT");
  const failure: Error = new Error("Target page, context or browser has been closed");
  await assert.rejects(
    withProcessAbort(async (signal: AbortSignal): Promise<never> => {
      // Invoke only the listener of the operation. Do not signal the runner.
      const [cancel] = process
        .rawListeners("SIGINT")
        .filter((listener): boolean => !prior.includes(listener));
      cancel!.call(process, "SIGINT");
      assert.equal(signal.aborted, true);
      throw failure;
    }),
    (error: unknown): boolean => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, "Interrupted by SIGINT.");
      assert.equal(error.cause, failure);
      return true;
    },
  );
  assert.deepEqual(process.rawListeners("SIGINT"), prior);
});

test("a failure without a signal stays as it is and takes the listeners off", async (): Promise<void> => {
  const prior = [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")];
  const failure: Error = new Error("refused");
  await assert.rejects(
    withProcessAbort(async (): Promise<never> => {
      throw failure;
    }),
    (error: unknown): boolean => error === failure,
  );
  assert.deepEqual(
    [process.rawListeners("SIGINT"), process.rawListeners("SIGTERM")],
    prior,
  );
});
