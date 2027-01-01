import { AutoMovieCompiler } from "@automovie/compiler";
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

test.each(["ordinary", "observe", "bounded"] as const)(
  "bounded archive delivery cannot spend a %s peer's repair on an exhausted experiment",
  async (mode) => {
    const { signal } = new AbortController();
    const acquire = createPageArchiveAdmission(signal, 1, PAGE_ARCHIVE_BYTES);
    const deliver = createResolvedArchiveDelivery(acquire, signal);
    const exhausted = AutoMovieCompiler.createJobTrial({ operations: 0 }, "bounded");
    const peer = mode === "ordinary" ? undefined : AutoMovieCompiler.createJobTrial({}, mode);
    const runs: string[] = [];
    const writes: number[] = [];
    const receive = async (result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>): Promise<void> => {
      assert.ok(result.success);
      writes.push(result.value.bytes[0]!);
    };
    const first = deliver("same", true, async () => {
      runs.push("exhausted");
      exhausted.debit("operations");
      exhausted.checkpoint!("bounded repair");
      return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(1) } };
    }, receive, exhausted, "generation");
    const repair = () => deliver("same", true, async () => {
      runs.push("peer");
      return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(2) } };
    }, receive, peer, "generation");
    // Queue both writers before the first dispatch. Only the two peers
    // have compatible budgets and may share the second reservation.
    await Promise.all([assert.rejects(first, /operations.*bounded repair/u), repair(), repair()]);
    assert.deepEqual(runs, ["exhausted", "peer"]);
    assert.deepEqual(writes, [2, 2]);
    assert.equal(exhausted.usage().spent.joins, 0);
    if (peer) assert.equal(peer.usage().spent.joins, 1);
    for (const trial of [exhausted, peer])
      if (trial) assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
    const release = await acquire(PAGE_ARCHIVE_BYTES);
    release();
  },
);

test("bounded archive delivery cannot borrow a successful response from an observing owner", async () => {
  const { signal } = new AbortController();
  const acquire = createPageArchiveAdmission(signal, 1, PAGE_ARCHIVE_BYTES);
  const deliver = createResolvedArchiveDelivery(acquire, signal);
  const observing = AutoMovieCompiler.createJobTrial({}, "observe");
  const exhausted = AutoMovieCompiler.createJobTrial({ operations: 0 }, "bounded");
  const runs: string[] = [];
  const writes: number[] = [];
  const receive = async (result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>): Promise<void> => {
    assert.ok(result.success);
    writes.push(result.value.bytes[0]!);
  };
  const first = deliver("same", false, async () => {
    runs.push("observed");
    return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(7) } };
  }, receive, observing);
  const ordinary = deliver("same", false, async () => assert.fail("ordinary reader should share"), receive);
  const last = deliver("same", false, async () => {
    runs.push("bounded");
    exhausted.debit("operations");
    exhausted.checkpoint!("bounded read");
    return { success: true as const, value: { identity: "input", bytes: Uint8Array.of(9) } };
  }, receive, exhausted);
  await Promise.all([first, ordinary, assert.rejects(last, /operations.*bounded read/u)]);
  assert.deepEqual(runs, ["observed", "bounded"]);
  assert.deepEqual(writes, [7, 7]);
  assert.equal(exhausted.usage().spent.joins, 0);
  assert.equal(exhausted.usage().spent.writes, 0);
  for (const trial of [observing, exhausted])
    assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  const release = await acquire(PAGE_ARCHIVE_BYTES);
  release();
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

test("a detached writer keeps the backing and admits a queued peer even when release throws", async () => {
  const signal = new AbortController().signal;
  const deliver = createResolvedArchiveDelivery(createPageArchiveAdmission(signal, 1, PAGE_ARCHIVE_BYTES), signal);
  const trial = AutoMovieCompiler.createJobTrial();
  const releaseError = new Error("drop failed");
  const writerError = new Error("writer failed");
  const meter = {
    ...trial,
    hold(buffer: ArrayBufferLike) {
      const drop = trial.hold(buffer);
      return () => { drop(); throw releaseError; };
    },
  };
  const calls: string[] = [];
  let finish!: () => void;
  let enter!: () => void;
  const slow = new Promise<void>((resolve) => { finish = resolve; });
  const started = new Promise<void>((resolve) => { enter = resolve; });
  const run = (key: string) => async () => {
    calls.push(key);
    return { success: true as const, value: { identity: key, bytes: Uint8Array.of(1, 2) } };
  };
  const first = deliver("a", false, run("a"), async () => {
    enter();
    await slow;
    throw writerError;
  }, meter);
  await started;
  const next = deliver("a", true, run("repair"), async () => {}, undefined, "new");
  await Promise.resolve();
  assert.deepEqual(calls, ["a"]);
  assert.equal(trial.usage().live, 2);
  assert.equal(trial.usage().reserved, PAGE_ARCHIVE_BYTES);
  finish();
  await assert.rejects(first, (error) => {
    assert.ok(error instanceof AggregateError);
    assert.deepEqual(error.errors, [writerError, releaseError]);
    assert.equal(error.cause, writerError);
    return true;
  });
  await next;
  assert.deepEqual(calls, ["a", "repair"]);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});
