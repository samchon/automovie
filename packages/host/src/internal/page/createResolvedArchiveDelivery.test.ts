import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { createPageArchiveAdmission } from "./createPageArchiveAdmission";
import { createResolvedArchiveDelivery } from "./createResolvedArchiveDelivery";

test("a forced delivery supersedes a slow normal writer and holds one reservation through its peers", async () => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, 3, 2 * PAGE_ARCHIVE_BYTES);
  const deliver = createResolvedArchiveDelivery(acquire, server.signal);
  const runs: number[] = [];
  const writes: number[] = [];
  const run = (id: number) => async () => {
    runs.push(id);
    return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(id) } };
  };
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const old = deliver("a", false, run(1), () => gate);
  let finish!: () => void;
  const slow = new Promise<void>((resolve) => { finish = resolve; });
  const forced = deliver("a", true, run(2), () => slow);
  const receive = async (result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>): Promise<void> => {
    assert.ok(result.success);
    writes.push(result.value.bytes[0]!);
  };
  await deliver("a", false, run(3), receive);
  const queued = deliver("b", false, run(4), receive);
  await deliver("a", true, run(5), receive);
  assert.deepEqual(runs, [1, 2]);
  assert.deepEqual(writes, [2, 2]);
  release();
  await Promise.all([old, queued]);
  await deliver("a", false, run(6), receive);
  assert.deepEqual(runs, [1, 2, 4]);
  assert.deepEqual(writes, [2, 2, 4, 2]);
  finish();
  await forced;
  await deliver("a", false, run(7), receive);
  assert.deepEqual(runs, [1, 2, 4, 7]);
  assert.deepEqual(writes, [2, 2, 4, 2, 7]);
});

test("a failed writer releases its reservation for a new delivery", async () => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, 1, PAGE_ARCHIVE_BYTES);
  const deliver = createResolvedArchiveDelivery(acquire, server.signal);
  let runs: number = 0;
  const run = async () => ({
    success: true as const,
    value: { identity: "input", bytes: Uint8Array.of(++runs) },
  });
  await assert.rejects(deliver("a", false, run, async () => {
    throw new Error("connection lost");
  }), /connection lost/u);
  await deliver("a", false, run, async (result) => {
    assert.ok(result.success);
    assert.deepEqual([...result.value.bytes], [2]);
  });
  assert.equal(runs, 2);
});
