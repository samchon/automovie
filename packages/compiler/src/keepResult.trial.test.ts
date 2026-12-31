import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "./index";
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
  await assert.rejects(
    limited.keepResult({ key: "box", run: () => limited.model.compile("box") }, refusedStorage),
    (error: unknown) => error instanceof Error && error.name === "TrialExhausted",
  );
  assert.equal(refusedStorage.calls.includes("store"), false);
  assert.equal(refusedStorage.objects.size, 0);
  assert.deepEqual([bounded.usage().live, bounded.usage().reserved], [0, 0]);
});
