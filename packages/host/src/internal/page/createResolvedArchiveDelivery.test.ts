import type { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { PAGE_ARCHIVE_BYTES } from "./PAGE_ARCHIVE_BYTES";
import { createPageArchiveAdmission } from "./createPageArchiveAdmission";
import { createResolvedArchiveDelivery } from "./createResolvedArchiveDelivery";

test("shares a replacement's peers and supersedes a settled repair while a slow writer remains", async () => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, 3, 2 * PAGE_ARCHIVE_BYTES);
  const deliver = createResolvedArchiveDelivery(acquire, server.signal);
  const runs: number[] = [];
  const writes: number[] = [];
  const run = (id: number) => async () => {
    runs.push(id);
    return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(id) } };
  };
  const receive = async (result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>): Promise<void> => {
    assert.ok(result.success);
    writes.push(result.value.bytes[0]!);
  };
  let release!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const old = deliver("a", false, run(1), () => gate);
  let finish!: () => void;
  const slow = new Promise<void>((resolve) => { finish = resolve; });
  const forced = deliver("a", true, run(2), () => slow, undefined, "repair-1");
  await deliver("a", false, run(3), receive);
  await deliver("a", true, run(30), receive, undefined, "repair-1");
  const queued = deliver("b", false, run(4), receive);
  const repair = deliver("a", true, run(5), receive, undefined, "repair-2");
  await Promise.resolve();
  // Both reservations are held by the slow writers, so the queued key waits first.
  assert.deepEqual(runs, [1, 2]);
  assert.deepEqual(writes, [2, 2]);
  release();
  await Promise.all([old, queued, repair]);
  // FIFO: the queued normal key runs before the fresh repair generation.
  assert.deepEqual(runs, [1, 2, 4, 5]);
  assert.deepEqual(writes, [2, 2, 4, 5]);
  // The slow writer still holds the older repair's reservation until it finishes.
  await deliver("a", false, run(6), receive);
  assert.deepEqual(runs, [1, 2, 4, 5, 6]);
  assert.deepEqual(writes, [2, 2, 4, 5, 6]);
  finish();
  await forced;
  await deliver("a", false, run(7), receive);
  assert.deepEqual(runs, [1, 2, 4, 5, 6, 7]);
  assert.deepEqual(writes, [2, 2, 4, 5, 6, 7]);
  const releaseAll = await acquire(2 * PAGE_ARCHIVE_BYTES);
  releaseAll();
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
  await assert.rejects(deliver("a", true, run, async () => {
    throw new Error("replacement lost");
  }, undefined, "repair-1"), /replacement lost/u);
  await deliver("a", true, run, async (result) => {
    assert.ok(result.success);
    assert.deepEqual([...result.value.bytes], [4]);
  }, undefined, "repair-2");
  assert.equal(runs, 4);
});

test("one disconnected writer leaves the shared result to its peer and later writers", async () => {
  const server = new AbortController();
  const acquire = createPageArchiveAdmission(server.signal, 2, PAGE_ARCHIVE_BYTES);
  const deliver = createResolvedArchiveDelivery(acquire, server.signal);
  let runs: number = 0;
  const run = async () => ({
    success: true as const,
    value: { identity: "input", bytes: Uint8Array.of(++runs) },
  });
  const failed = deliver("a", false, run, async () => {
    throw new Error("connection lost");
  });
  const peer = deliver("a", false, run, async (result) => {
    assert.ok(result.success);
    assert.deepEqual([...result.value.bytes], [1]);
  });
  await assert.rejects(failed, /connection lost/u);
  await peer;
  assert.equal(runs, 1);
  await deliver("a", false, run, async (result) => {
    assert.ok(result.success);
    assert.deepEqual([...result.value.bytes], [2]);
  });
  assert.equal(runs, 2);
});

test("shutdown drains pending runs without new starts or writes and releases each reservation once", async () => {
  const server = new AbortController();
  const admission = createPageArchiveAdmission(server.signal, 1, PAGE_ARCHIVE_BYTES);
  let releases: number = 0;
  const acquire = async (bytes: number): Promise<() => void> => {
    const release = await admission(bytes);
    let done: boolean = false;
    return (): void => {
      if (done) return;
      done = true;
      releases++;
      release();
    };
  };
  const deliver = createResolvedArchiveDelivery(acquire, server.signal);
  let started: number = 0;
  let writes: number = 0;
  let releaseRun!: () => void;
  const gate = new Promise<void>((resolve) => { releaseRun = resolve; });
  let enteredRun!: () => void;
  const running = new Promise<void>((resolve) => { enteredRun = resolve; });
  const run = async () => {
    started++;
    enteredRun();
    await gate;
    return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(1) } };
  };
  const first = deliver("a", false, run, async () => { writes++; });
  const queued = deliver("b", false, run, async () => { writes++; });
  await running;
  assert.equal(started, 1);
  server.abort(new Error("shutdown"));
  await assert.rejects(queued, /shutdown/u);
  assert.equal(started, 1);
  releaseRun();
  await assert.rejects(first, /shutdown/u);
  assert.equal(writes, 0);
  assert.equal(releases, 1);
  await assert.rejects(deliver("c", false, run, async () => { writes++; }), /shutdown/u);
  assert.equal(started, 1);
  assert.equal(writes, 0);
});
