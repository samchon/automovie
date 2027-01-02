import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "../../index";
import { createJobTrial } from "../job/createJobTrial";
import { TrialExhausted } from "../job/TrialExhausted";
import { box } from "../test/box";
import { createStorage } from "../test/createStorage";
import { query } from "../test/query";
import { read } from "../test/read";
import { cloneProjection } from "./cloneProjection";
import { createDatabase } from "./createDatabase";
import type { IStore } from "./IStore";
import { publicationCopies } from "./publicationCopies";
import { readArchive } from "./readArchive";
import { releaseAll } from "./releaseAll";
import { reserveCopy } from "./reserveCopy";
import { writeArchive } from "./writeArchive";

test("a refused binary edit keeps the root, pin, findings and pending job", async () => {
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  using control = new AutoMovieCompiler();
  const root = { ...box(), extra: Uint8Array.of(1, 2, 3, 4) };
  assert.ok(compiler.add(root).success);
  assert.ok(control.add(root).success);
  const before = control.model.product("box", { type: "restExtent" });
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), before);
  const pin = compiler.pin();
  let enter!: () => void;
  let finish!: () => void;
  const entered = new Promise<void>((resolve) => { enter = resolve; });
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const storage = createStorage();
  const job = compiler.runJob({
    name: "pending", identity: "input", sdkIdentity: "sdk", maximumBytes: 4, storage,
    async run() {
      enter();
      await pending;
      return { identity: "input", bytes: Uint8Array.of(1, 2, 3, 4) };
    },
    verify: () => null,
  });
  await entered;
  const trial = createJobTrial({ traversed: 0 }, "bounded");
  active = trial;
  const update = { ...box(2), extra: Uint8Array.of(5, 6, 7, 8) };
  const sibling = { ...box(3), id: "sibling" };
  assert.throws(
    () => compiler.edit({ update: [update], add: [sibling] }),
    (error: unknown) => error instanceof TrialExhausted &&
      error.message.includes("Unresolved work includes measuring an edit."),
  );
  active = undefined;
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), before);
  assert.deepEqual(pin.model.product("box", { type: "restExtent" }), before);
  assert.ok(!compiler.model.product("sibling", { type: "restExtent" }).success);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  finish();
  const answer = await job;
  assert.ok(answer.success);
  assert.deepEqual([...answer.value.bytes], [1, 2, 3, 4]);
  assert.deepEqual(storage.calls, ["read", "store"]);
  pin.release();
});

test.each([8, 16])("trim snapshots at most one list when all %i answers exceed capacity", (count) => {
  for (const capacity of [0, Infinity]) {
    const trial = createJobTrial({}, "bounded");
    let cleanup = 0;
    const meter: IAutoMovieCompilerJobRequest.ITrial = {
      ...trial,
      reserve(bytes, kind) {
        if (kind === "cleanup") cleanup += bytes;
        return trial.reserve(bytes, kind);
      },
    };
    const evictions: string[] = [];
    const db = createDatabase({
      capacity, trial: () => meter,
      observe(event) { if (event.type === "evict") evictions.push(event.name); },
    });
    try {
      let starts = 0;
      const answer = query(db, "row", (_, key) => {
        ++starts;
        return Uint8Array.of(Number(key));
      });
      const keys = Array.from({ length: count }, (_, i) => i);
      for (const round of [1, 2]) {
        cleanup = 0;
        const result = read(db, (context) => keys.map((i) => answer(context, String(i))[0]));
        assert.deepEqual(result, keys);
        assert.equal(starts, capacity ? count : count * round);
        assert.equal(evictions.length, capacity ? 0 : count * round);
        assert.ok(cleanup <= (capacity ? 0 : 8 * count), String(cleanup));
        if (!capacity) assert.equal(db.memory().retained, 0);
        assert.deepEqual([trial.usage().live, trial.usage().reserved, trial.usage().exceeded], [0, 0, null]);
      }
    } finally {
      db.close();
    }
  }
});

test("trim completes under exhaustion after a child record and later provider failure", () => {
  const trial = createJobTrial({ live: 256 }, "bounded");
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined = trial;
  const db = createDatabase({ capacity: 64, trial: () => active });
  try {
    const inner = query(db, "inner", () => Array.from({ length: 8 }, (_, i) => i));
    const outer = query(db, "outer", (context) => {
      const value = inner(context, "");
      const work = context.work?.();
      if (!work) throw new Error("Expected provider work.");
      work.reserve(1 << 20);
      return value;
    });
    assert.throws(() => read(db, (context) => outer(context, "")), (error: unknown) =>
      error instanceof TrialExhausted && error.message.includes("Unresolved work includes a provider calculation."));
    assert.ok(db.memory().retained <= 64);
    assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
    active = undefined;
    assert.deepEqual(read(db, (context) => inner(context, "")), [0, 1, 2, 3, 4, 5, 6, 7]);
  } finally {
    db.close();
  }
});

test.each([false, true])("copy teardown preserves the first thrown undefined unless sampling fails (%s)", (failSample) => {
  const base = createJobTrial();
  const sampleError = new Error("final sample");
  const failures: unknown[] = [undefined, new Error("second release")];
  const drops: number[] = [];
  let copying = false;
  let sampling = failSample;
  const trial: IAutoMovieCompilerJobRequest.ITrial = {
    ...base,
    reserve(bytes, kind) {
      const drop = base.reserve(bytes, kind);
      if (!copying) return drop;
      return () => {
        drop();
        drops.push(bytes);
        throw failures[drops.length - 1];
      };
    },
    sample(...args) {
      base.sample(...args);
      if (sampling && drops.length === 2) {
        sampling = false;
        throw sampleError;
      }
    },
  };
  const db = createDatabase({ trial: () => trial });
  try {
    let caught: unknown = Symbol();
    try {
      read(db, () => {
        copying = true;
        reserveCopy(db.store, 3)(new ArrayBuffer(3));
        reserveCopy(db.store, 5)(new ArrayBuffer(5));
        copying = false;
        throw new Error("provider");
      });
    } catch (error) {
      caught = error;
    }
    assert.equal(caught, failSample ? sampleError : undefined);
    assert.deepEqual(drops, [3, 5]);
    assert.equal(db.store.trialCopies, undefined);
    assert.equal(db.store.activeTrial, undefined);
    assert.equal(base.usage().live, 0);
    assert.equal(read(db, () => 7), 7);
    assert.deepEqual(drops, [3, 5]);
  } finally {
    db.close();
  }
});

test("a projection copy that fails after one adopted buffer releases every reservation", () => {
  const trial = createJobTrial();
  let reserves = 0;
  const forward: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    reserve(bytes, kind) {
      if (++reserves === 3) throw new TrialExhausted("live", "copying a projection");
      return trial.reserve(bytes, kind);
    },
  };
  const store = { activeTrial: forward } as unknown as IStore;
  assert.throws(
    () => cloneProjection(store, { a: new Uint8Array(4), b: new Uint8Array(8) }),
    (error: unknown) => error instanceof TrialExhausted,
  );
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("an archive envelope refusal releases the held encoded buffer", () => {
  const expected = writeArchive([], createJobTrial());
  const size = expected.length;
  const backing = 256;
  const trial = createJobTrial({ live: backing + size - 1 }, "bounded");
  assert.throws(
    () => writeArchive([], trial),
    (error: unknown) => error instanceof TrialExhausted,
  );
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.equal(trial.usage().exceeded, "live");
  assert.ok(trial.usage().peak.live >= backing);
  const exact = createJobTrial({ live: backing + size }, "bounded");
  assert.deepEqual(writeArchive([], exact), expected);
  assert.equal(exact.usage().exceeded, null);
  assert.deepEqual([exact.usage().live, exact.usage().reserved], [0, 0]);
});

test("a first retained breach refuses the edit before committing", () => {
  const trial = createJobTrial({ retained: 0 }, "bounded");
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  using control = new AutoMovieCompiler();
  const before = control.model.product("box", { type: "restExtent" });
  active = trial;
  assert.throws(() => compiler.add(box()), (error: unknown) =>
    error instanceof TrialExhausted && error.message.includes("Unresolved work includes accepting an edit."));
  assert.equal(trial.usage().exceeded, "retained");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  active = undefined;
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), before);
});

test("an ordinary allocation after an earlier breach still rejects", () => {
  const trial = createJobTrial({ operations: 0, live: 0 }, "bounded");
  trial.debit("operations");
  assert.equal(trial.usage().exceeded, "operations");
  assert.throws(() => trial.reserve(1), (error: unknown) => error instanceof TrialExhausted);
  assert.equal(trial.usage().live, 0);
});

test("a dependency breach during indexed replacement keeps the pin and pending job", async () => {
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  using control = new AutoMovieCompiler();
  assert.ok(compiler.add(box(1)).success);
  assert.ok(control.add(box(1)).success);
  assert.ok(compiler.update(box(2)).success);
  assert.ok(control.update(box(2)).success);
  const expected = control.model.product("box", { type: "restExtent" });
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), expected);
  const pin = compiler.pin();
  let enter!: () => void;
  let finish!: () => void;
  const entered = new Promise<void>((resolve) => { enter = resolve; });
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const storage = createStorage();
  const job = compiler.runJob({
    name: "pending", identity: "input", sdkIdentity: "sdk", maximumBytes: 4, storage,
    async run() {
      enter();
      await pending;
      return { identity: "input", bytes: Uint8Array.of(1, 2, 3, 4) };
    },
    verify: () => null,
  });
  await entered;
  const trial = createJobTrial({ dependencies: 0 }, "bounded");
  active = trial;
  assert.throws(() => compiler.update(box(3)), (error: unknown) =>
    error instanceof TrialExhausted && error.message.includes("Unresolved work includes accepting an edit."));
  active = undefined;
  assert.equal(trial.usage().exceeded, "dependencies");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), expected);
  assert.deepEqual(pin.model.product("box", { type: "restExtent" }), expected);
  finish();
  const answer = await job;
  assert.ok(answer.success);
  assert.deepEqual(storage.calls, ["read", "store"]);
  pin.release();
});

test("bounded child leases snapshot reentrant allowances before dividing the remainder", () => {
  const parent = createJobTrial({ operations: 9, live: 12, retained: 7 }, "bounded");
  let reads = 0;
  const first = parent.beginChild({
    get operations() {
      ++reads;
      assert.ok(parent.debit("operations", 2));
      return 3;
    },
    live: 5, retained: 2,
  });
  const second = parent.beginChild();
  assert.equal(reads, 1);
  assert.equal(first.mode, "bounded");
  assert.ok(Object.isFrozen(first.limits));
  assert.deepEqual([first, second].map(({ limits }) => [
    limits.operations, limits.live, limits.retained,
  ]), [[4, 7, 5], [3, 5, 2]]);
  const child = createJobTrial(second.limits, "bounded");
  assert.ok(child.debit("operations", 2));
  child.reserve(5)();
  second.finish(child.usage());
  second.finish(undefined);
  assert.ok(parent.debit("operations"));
  parent.reserve(5)();
  const other = createJobTrial(first.limits, "bounded");
  other.reserve(7)();
  assert.ok(other.debit("operations", 4));
  first.finish(other.usage());
  const usage = parent.usage();
  assert.equal(usage.incomplete, false);
  assert.equal(usage.spent.operations, 9);
  assert.equal(usage.allocated, 17);
  assert.equal(usage.peak.live, 12);
  assert.equal(usage.exceeded, null);
  assert.equal(usage.live, 0);
});

test("a failed child report settles once and permits mandatory cleanup after refusal", () => {
  const trial = createJobTrial({ live: 4 }, "bounded");
  const child = trial.beginChild();
  let reads = 0;
  const report = {
    get spent(): never {
      ++reads;
      throw new Error("unreadable report");
    },
  };
  assert.throws(() => child.finish(report), /unreadable report/);
  child.finish(report);
  assert.equal(reads, 1);
  assert.ok(trial.usage().incomplete);
  assert.throws(() => trial.reserve(1), TrialExhausted);
  const release = trial.reserve(4, "cleanup");
  assert.equal(trial.usage().live, 4);
  release();
  release();
  assert.equal(trial.usage().live, 0);
  assert.equal(trial.usage().allocated, 4);
});

test.each([3, 4])("bounded parent keeps exactly %i bytes during a live child lease", (live) => {
  const trial = createJobTrial({ live: 9 }, "bounded");
  const child = trial.beginChild({ live });
  assert.equal(child.limits.live, 9 - live);
  if (live === 4) trial.reserve(4)();
  else assert.throws(() => trial.reserve(4), TrialExhausted);
  child.finish(createJobTrial(child.limits, "bounded").usage());
  assert.equal(trial.usage().exceeded, live === 4 ? null : "live");
  assert.equal(trial.usage().live, 0);
});

test("a refused declaration batch never names an unadmitted owner", () => {
  let active: IAutoMovieCompilerJobRequest.ITrial | undefined;
  using compiler = new AutoMovieCompiler({ trial: () => active });
  assert.ok(compiler.add(box()).success);
  const before = compiler.model.product("box", { type: "restExtent" });
  let names = 0;
  const replacement = {
    ...box(2),
    get id() { ++names; return "box"; },
  };
  active = createJobTrial({ dependencies: 0 }, "bounded");
  assert.throws(() => compiler.edit({ update: [replacement] }), TrialExhausted);
  assert.equal(names, 0);
  assert.equal(active.usage().exceeded, "dependencies");
  assert.equal(active.usage().live, 0);
  active = undefined;
  assert.deepEqual(compiler.model.product("box", { type: "restExtent" }), before);
});

test("child reports read only accounting fields and reject a malformed nested peak", () => {
  for (const invalid of [false, true]) {
    const parent = createJobTrial({ live: 9 }, "bounded");
    const child = parent.beginChild();
    const usage = createJobTrial(child.limits, "bounded").usage();
    child.finish({
      ...usage,
      peak: { ...usage.peak, live: invalid ? NaN : 0 },
      get payload(): never { return assert.fail("unrelated child data was cloned"); },
    });
    assert.equal(parent.usage().incomplete, invalid);
    if (invalid) assert.throws(() => parent.reserve(1), TrialExhausted);
    else parent.reserve(9)();
    assert.equal(parent.usage().live, 0);
  }
});

test("finding publication charges the accessor snapshot before reading each value", () => {
  // Two object identities, one field and two map pairs overlap the five output slots.
  const peak = 8 * (2 * 2 + 1 + 4 + 5);
  for (const live of [23, peak - 1, peak]) {
    const trial = createJobTrial({ live }, "bounded");
    const entries = new Map([[1, 3], [2, 4]]);
    let reads = 0;
    const copy = () => {
      using copies = publicationCopies(trial);
      return copies.clone({ get entries() { ++reads; return entries; } });
    };
    if (live < peak) assert.throws(copy, TrialExhausted);
    else {
      const result = copy();
      assert.notEqual(result.entries, entries);
      assert.deepEqual([...result.entries], [[1, 3], [2, 4]]);
      assert.equal(trial.usage().peak.live, peak);
    }
    assert.equal(reads, live < 24 ? 0 : 1);
    assert.equal(trial.usage().live, 0);
  }
});

test("a refused scalar traversal stops at the first unpaid entry and cleanup keeps the first failure", () => {
  const trial = createJobTrial({ operations: 3 }, "bounded");
  using copies = publicationCopies(trial);
  assert.throws(() => copies.clone(new Set([1, 2, 3, 4, 5])), TrialExhausted);
  assert.equal(trial.usage().spent.operations, 4);
  const drops: number[] = [];
  const release = (n: number) => () => {
    drops.push(n);
    if (n !== 2) throw new Error("drop " + n);
  };
  const first = [release(1), release(2)];
  const second = [release(3)];
  assert.throws(() => releaseAll(first, second), /drop 1/);
  releaseAll(first, second);
  assert.deepEqual(drops, [1, 2, 3]);
});

test("archive expansion charges only distinct consecutive vectors and stops before a refused row", () => {
  const reads = ["a", "b"].map((id) => ({
    collection: "parts", root: id, id, path: [], mode: "presence" as const, digest: "present",
  }));
  const rows = [reads, reads, [...reads].reverse()].map((ordered, i) => ({
    name: "read", version: String(i), reads: ordered, answer: Uint8Array.of(i),
  }));
  const bytes = writeArchive(rows);
  // Two table entries, then three rows with two validations and two expansion visits each.
  for (const dependencies of [16, 17]) {
    const trial = createJobTrial({ dependencies }, "bounded");
    const lengths: number[] = [];
    const decode = () => readArchive(bytes, assert.fail, trial, undefined, (size) => lengths.push(size));
    if (dependencies === 16) assert.throws(decode, TrialExhausted);
    else {
      const decoded = decode();
      assert.deepEqual(decoded, rows);
      assert.equal(decoded[0]!.reads, decoded[1]!.reads);
      assert.notEqual(decoded[1]!.reads, decoded[2]!.reads);
    }
    assert.deepEqual(lengths, dependencies === 16 ? [16] : [16, 16]);
    assert.equal(trial.usage().spent.dependencies, 17);
  }
});
