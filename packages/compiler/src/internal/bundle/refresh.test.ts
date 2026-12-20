import assert from "node:assert/strict";
import { test } from "vitest";

import { refresh } from "./refresh";

test("skip unchanged builds and reload only changed bytes", async (): Promise<void> => {
  const bytes: Uint8Array = new Uint8Array([1, 2]);
  const initial: Awaited<ReturnType<typeof refresh>> = await refresh("first", async () => bytes);
  assert.ok(initial.success);
  assert.notEqual(initial.value.bytes, bytes);
  const skipped: Awaited<ReturnType<typeof refresh>> = await refresh("first", async () => assert.fail(), initial.value);
  assert.ok(skipped.success);
  assert.equal(skipped.value.bytes, null);
  const reused: Awaited<ReturnType<typeof refresh>> = await refresh("second", async () => bytes, skipped.value);
  assert.ok(reused.success);
  assert.equal(reused.value.bytes, null);
  bytes[0] = 3;
  const failed: Awaited<ReturnType<typeof refresh>> = await refresh("third", async () => { throw new Error("build"); }, reused.value);
  assert.ok(!failed.success);
  const loaded: Awaited<ReturnType<typeof refresh>> = await refresh("third", async () => bytes, reused.value);
  assert.ok(loaded.success);
  assert.notEqual(loaded.value.compilerDigest, initial.value.compilerDigest);
  assert.equal(initial.value.bytes?.[0], 1);
});
