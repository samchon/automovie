import assert from "node:assert/strict";
import { test } from "vitest";

import { createViteServer } from "./createViteServer";

test("takes off the SIGTERM listeners of a server only for a caller that handles the signal", async (): Promise<void> => {
  const prior = process.listeners("SIGTERM");
  function exit(): void {
    assert.fail("the server ends the process");
  }
  const create = async (): Promise<string> => {
    process.on("SIGTERM", exit);
    return "server";
  };
  try {
    assert.equal(await createViteServer(create, undefined), "server");
    assert.deepEqual(process.listeners("SIGTERM"), [...prior, exit]);
    process.off("SIGTERM", exit);

    const { signal } = new AbortController();
    assert.equal(await createViteServer(create, signal), "server");
    assert.deepEqual(process.listeners("SIGTERM"), prior);

    // A creation that fails after it listened leaves nothing either.
    const failure: Error = new Error("port in use");
    await assert.rejects(
      createViteServer(async (): Promise<never> => {
        await create();
        throw failure;
      }, signal),
      (error: unknown): boolean => error === failure,
    );
    assert.deepEqual(process.listeners("SIGTERM"), prior);
  } finally {
    process.removeListener("SIGTERM", exit);
  }
});

test("creates no server after the interruption", async (): Promise<void> => {
  const reason: Error = new Error("Interrupted by SIGINT.");
  await assert.rejects(
    createViteServer(
      async (): Promise<never> => assert.fail("a server was created"),
      AbortSignal.abort(reason),
    ),
    (error: unknown): boolean => error === reason,
  );
});
