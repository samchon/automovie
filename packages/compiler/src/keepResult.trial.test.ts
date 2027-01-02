import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { box } from "./internal/test/box";
import { createStorage } from "./internal/test/createStorage";

const identity = (): {
  readonly productionDigest: string;
  readonly compilerDigest: string;
  readonly runtime: string;
  readonly platform: string;
  readonly architecture: string;
} => ({
  productionDigest: "source",
  compilerDigest: "one",
  runtime: "node",
  platform: "any",
  architecture: "any",
});

test("failed kept-result writers report storage warnings with trial counts and no leaks", async () => {
  for (const outcome of ["false", "throw"] as const) {
    const trial = AutoMovieCompiler.createJobTrial();
    using compiler = new AutoMovieCompiler({ trial: () => trial, identity });
    assert.ok(compiler.add(box()).success);
    const storage = createStorage();
    const kept = await compiler.keepResult(
      { key: "box", run: () => compiler.model.compile("box") },
      {
        ...storage,
        async store() {
          if (outcome === "throw") throw new Error("No space.");
          return false;
        },
      },
    );
    assert.ok(kept.success);
    assert.equal(kept.value.size, 0);
    assert.equal(kept.warnings?.filter(({ kind }) => kind === "storage").length, 1);
    assert.equal(storage.objects.size, 0);
    assert.equal(trial.usage().spent.publications, 1);
    assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  }
});

test("an edit during a pending kept-result store reports stale with a null value and releases reservations", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  using compiler = new AutoMovieCompiler({ trial: () => trial, identity });
  assert.ok(compiler.add(box()).success);
  let enter!: () => void;
  let finish!: () => void;
  const entered = new Promise<void>((resolve) => { enter = resolve; });
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const storage = createStorage();
  const kept = compiler.keepResult(
    { key: "box", run: () => compiler.model.compile("box") },
    {
      ...storage,
      async store() {
        storage.calls.push("store");
        enter();
        await pending;
        return false;
      },
    },
  );
  await entered;
  assert.ok(trial.usage().live > 0);
  assert.ok(compiler.update(box(2)).success);
  finish();
  const result = await kept;
  assert.ok(!result.success && result.value === null);
  assert.ok(result.errors.some(({ kind }) => kind === "stale"));
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.equal(storage.calls.includes("store"), true);
  assert.equal(storage.objects.size, 0);
});

test("an observe trial preserves a rebuilt kept result while a bounded trial refuses before reading", async () => {
  const observed = AutoMovieCompiler.createJobTrial({ occurrences: 0 });
  using measured = new AutoMovieCompiler({ trial: () => observed, identity });
  assert.ok(measured.add(box()).success);
  const storage = createStorage();
  const kept = await measured.keepResult(
    { key: "box", run: () => measured.model.compile("box") },
    storage,
  );
  assert.ok(kept.success);
  assert.equal(kept.value.type, "rebuilt");
  assert.equal(observed.usage().exceeded, "occurrences");
  assert.deepEqual([observed.usage().live, observed.usage().reserved], [0, 0]);

  const bounded = AutoMovieCompiler.createJobTrial({ occurrences: 0 }, "bounded");
  using limited = new AutoMovieCompiler({ trial: () => bounded, identity });
  assert.ok(limited.add(box()).success);
  const refusedStorage = createStorage();
  let calls = 0;
  await assert.rejects(
    limited.keepResult({
      key: "box",
      run: () => {
        ++calls;
        return limited.model.compile("box");
      },
    }, refusedStorage),
    (error: unknown) => error instanceof Error && error.name === "TrialExhausted" &&
      error.message.includes("Unresolved work includes reading a stored archive."),
  );
  assert.equal(calls, 0);
  assert.deepEqual(refusedStorage.calls, []);
  assert.equal(refusedStorage.objects.size, 0);
  assert.equal(bounded.usage().stoppedAt, "reading a stored archive");
  assert.deepEqual([bounded.usage().live, bounded.usage().reserved], [0, 0]);
});

test("a publication-only bounded breach charges one publication and writes nothing", async () => {
  const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const forward = {
    ...trial,
    dispatch(action: IAutoMovieCompilerJobRequest.Action) {
      if (action === "publications") {
        const remaining = trial.usage().limits.operations - trial.usage().spent.operations;
        if (remaining > 0) trial.debit("operations", remaining);
      }
      return trial.dispatch(action);
    },
  };
  using compiler = new AutoMovieCompiler({ trial: () => forward, identity });
  assert.ok(compiler.add(box()).success);
  const storage = createStorage();
  let runs = 0;
  await assert.rejects(
    compiler.keepResult({
      key: "box",
      run: () => {
        ++runs;
        return compiler.model.compile("box");
      },
    }, storage),
    (error: unknown) => error instanceof Error && error.name === "TrialExhausted" &&
      error.message.includes("Unresolved work includes publishing a stored archive."),
  );
  assert.equal(runs, 1);
  assert.equal(storage.calls.includes("store"), false);
  assert.equal(storage.objects.size, 0);
  assert.equal(trial.usage().spent.publications, 1);
  assert.equal(trial.usage().exceeded, "operations");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a conditional kept-result replacement keeps the newer generation and bytes", async () => {
  const storage = createStorage();
  let first!: () => void;
  let finish!: () => void;
  const entered = new Promise<void>((resolve) => { first = resolve; });
  const pending = new Promise<void>((resolve) => { finish = resolve; });
  const slowIdentity = () => ({
    productionDigest: "source", compilerDigest: "one", runtime: "node", platform: "any", architecture: "any",
  });
  const trialA = AutoMovieCompiler.createJobTrial();
  using firstCompiler = new AutoMovieCompiler({ trial: () => trialA, identity: slowIdentity });
  assert.ok(firstCompiler.add(box(1)).success);
  const kept = firstCompiler.keepResult(
    { key: "box", run: () => firstCompiler.model.compile("box") },
    {
      ...storage,
      async store(request) {
        storage.calls.push("store");
        first();
        await pending;
        return storage.store(request);
      },
    },
  );
  await entered;
  const trialB = AutoMovieCompiler.createJobTrial();
  using secondCompiler = new AutoMovieCompiler({ trial: () => trialB, identity: slowIdentity });
  assert.ok(secondCompiler.add(box(2)).success);
  const replacement = await secondCompiler.keepResult(
    { key: "box", run: () => secondCompiler.model.compile("box") },
    storage,
  );
  assert.ok(replacement.success);
  assert.ok(replacement.value.size > 0);
  const stored = storage.objects.get(replacement.value.address);
  assert.ok(stored);
  const generation = stored.generation;
  const bytes = [...stored.bytes];
  finish();
  const stale = await kept;
  assert.ok(stale.success);
  assert.equal(stale.value.size, 0);
  assert.equal(stale.warnings?.filter(({ kind }) => kind === "storage").length, 1);
  assert.equal(stale.value.address, replacement.value.address);
  assert.deepEqual([...storage.objects.get(replacement.value.address)!.bytes], bytes);
  assert.equal(storage.objects.get(replacement.value.address)!.generation, generation);
  assert.deepEqual([trialA.usage().live, trialA.usage().reserved], [0, 0]);
  assert.deepEqual([trialB.usage().live, trialB.usage().reserved], [0, 0]);
});
