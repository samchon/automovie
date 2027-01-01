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
