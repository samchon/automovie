import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { box } from "./internal/test/box";
import { createStorage } from "./internal/test/createStorage";

function createBarrier(): {
  readonly wait: Promise<void>;
  readonly release: () => void;
} {
  let release!: () => void;
  const wait = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { wait, release };
}

test("a conditional writer race keeps the verified replacement generation and reports stale once", async () => {
  const storage = createStorage();
  const entered = createBarrier();
  const release = createBarrier();
  const firstTrial = AutoMovieCompiler.createJobTrial();
  const secondTrial = AutoMovieCompiler.createJobTrial();
  using first = new AutoMovieCompiler();
  using second = new AutoMovieCompiler();
  const address = AutoMovieCompiler.jobAddress("race", "id", "sdk");
  const request = (trial: IAutoMovieCompilerJobRequest.ITrial, bytes: Uint8Array, replace = false): IAutoMovieCompilerJobRequest => ({
    name: "race", identity: "id", sdkIdentity: "sdk", maximumBytes: bytes.length, storage, trial, replace,
    run: async () => ({ identity: "id", bytes }),
    verify: () => null,
  });
  const slow = first.runJob({
    ...request(firstTrial, Uint8Array.of(1), false),
    storage: {
      ...storage,
      async store(storeRequest) {
        entered.release();
        await release.wait;
        return storage.store(storeRequest);
      },
    },
  });
  await entered.wait;
  const replacement = await second.runJob(request(secondTrial, Uint8Array.of(2), true));
  assert.ok(replacement.success);
  release.release();
  const stale = await slow;
  assert.ok(!stale.success && stale.value === null);
  assert.equal(stale.errors[0]?.kind, "stale");
  assert.deepEqual([...storage.objects.get(address)!.bytes], [2]);
  assert.deepEqual([firstTrial.usage().live, firstTrial.usage().reserved], [0, 0]);
  assert.deepEqual([secondTrial.usage().live, secondTrial.usage().reserved], [0, 0]);
  assert.equal(firstTrial.usage().spent.publications, 1);
  assert.equal(secondTrial.usage().spent.publications, 1);
});

test("interleaved joined and independent jobs keep queue operations and live reservations", async () => {
  const trial = AutoMovieCompiler.createJobTrial();
  using first = new AutoMovieCompiler({ trial: () => trial, jobs: { concurrency: 4, maximumBytes: 8 } });
  using second = new AutoMovieCompiler({ trial: () => trial, jobs: { concurrency: 4, maximumBytes: 8 } });
  const storage = createStorage();
  assert.ok(first.add(box()).success);
  const pin = first.pin();
  const pinned = pin.model.product("box", { type: "restExtent" });
  assert.ok(pinned.success);
  assert.ok(first.update(box(2)).success);
  assert.deepEqual(pin.model.product("box", { type: "restExtent" }), pinned);
  const entered = createBarrier();
  const release = createBarrier();
  const independentEntered = createBarrier();
  const independentRelease = createBarrier();
  const abort = new AbortController();
  const verifyShared = async (): Promise<null> => {
    entered.release();
    await release.wait;
    return null;
  };
  const shared = (signal?: AbortSignal): IAutoMovieCompilerJobRequest => ({
    name: "shared", identity: "same", sdkIdentity: "sdk", maximumBytes: 1, storage, trial,
    ...(signal && { signal }),
    run: async () => ({ identity: "same", bytes: Uint8Array.of(1) }),
    verify: verifyShared,
  });
  const firstCaller = first.runJob(shared(abort.signal));
  const secondCaller = first.runJob(shared());
  await entered.wait;
  const independent = first.runJob({
    name: "independent", identity: "other", sdkIdentity: "sdk", maximumBytes: 1, storage, trial,
    run: async () => {
      independentEntered.release();
      await independentRelease.wait;
      return { identity: "other", bytes: Uint8Array.of(3) };
    },
    verify: () => null,
  });
  await independentEntered.wait;
  const replacement = await second.runJob({
    name: "shared", identity: "same", sdkIdentity: "sdk", maximumBytes: 1, storage, trial, replace: true,
    run: async () => ({ identity: "same", bytes: Uint8Array.of(2) }),
    verify: () => null,
  });
  assert.ok(replacement.success);
  const during = trial.usage();
  assert.equal(during.live, 2);
  assert.equal(during.reserved, 2);
  abort.abort();
  release.release();
  independentRelease.release();
  const [cancelled, stale, independentAnswer] = await Promise.all([firstCaller, secondCaller, independent]);
  assert.ok(!cancelled.success && cancelled.errors[0]?.kind === "stale");
  assert.ok(!stale.success && stale.errors[0]?.kind === "stale");
  assert.ok(independentAnswer.success);
  const failed = await first.runJob({
    name: "failed", identity: "failed", sdkIdentity: "sdk", maximumBytes: 1, storage, trial,
    run: async () => ({ identity: "failed", bytes: Uint8Array.of(4) }),
    verify: () => "Refused.",
  });
  assert.ok(!failed.success && failed.errors[0]?.kind === "result");
  pin.release();
  await new Promise<void>((resolve) => setImmediate(resolve));
  const usage = trial.usage();
  assert.deepEqual({
    joins: usage.spent.joins,
    reads: usage.spent.reads,
    builds: usage.spent.builds,
    verifications: usage.spent.verifications,
    publications: usage.spent.publications,
    handouts: usage.spent.handouts,
    fallbacks: usage.spent.fallbacks,
  }, {
    joins: 1, reads: 4, builds: 4, verifications: 4, publications: 3, handouts: 2, fallbacks: 0,
  });
  assert.deepEqual([usage.live, usage.reserved], [0, 0]);
  assert.equal(storage.objects.size, 2);
  assert.deepEqual([...storage.objects.get(AutoMovieCompiler.jobAddress("shared", "same", "sdk"))!.bytes], [2]);
  assert.deepEqual([...storage.objects.get(AutoMovieCompiler.jobAddress("independent", "other", "sdk"))!.bytes], [3]);
});
