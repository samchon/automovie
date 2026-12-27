import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { test } from "vitest";

import { closeOnAbort } from "./closeOnAbort";

test("closes once on the abort and answers its owner with that close and its failure", async (): Promise<void> => {
  const failure: Error = new Error("close refused");
  const controller: AbortController = new AbortController();
  let closes: number = 0;
  const close: () => Promise<void> = closeOnAbort(async (): Promise<void> => {
    ++closes;
    throw failure;
  }, controller.signal);
  assert.equal(closes, 0);
  controller.abort();
  assert.equal(closes, 1);
  for (let call: number = 0; call < 2; ++call)
    await assert.rejects(close(), (error: unknown): boolean => error === failure);
  assert.equal(closes, 1);
});

test("an owner that closes first leaves nothing on the signal", async (): Promise<void> => {
  const controller: AbortController = new AbortController();
  let closes: number = 0;
  const close: () => Promise<void> = closeOnAbort(async (): Promise<void> => {
    ++closes;
  }, controller.signal);
  await close();
  assert.equal(getEventListeners(controller.signal, "abort").length, 0);
  controller.abort();
  await close();
  assert.equal(closes, 1);
});

test("closes at once a resource that opened after the abort", async (): Promise<void> => {
  let closes: number = 0;
  const close: () => Promise<void> = closeOnAbort(async (): Promise<void> => {
    ++closes;
  }, AbortSignal.abort());
  assert.equal(closes, 1);
  await close();
  assert.equal(closes, 1);
});
