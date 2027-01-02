import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler, type IAutoMovieCompilerJobRequest } from "./index";
import { createStorage } from "./internal/test/createStorage";
import { sequence } from "./internal/test/sequence";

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

const B = 8;

function job(
  trial: IAutoMovieCompilerJobRequest.ITrial,
  storage: IAutoMovieCompilerJobRequest["storage"],
  overrides: Partial<IAutoMovieCompilerJobRequest> = {},
): IAutoMovieCompilerJobRequest {
  return {
    name: "item",
    identity: "input",
    sdkIdentity: "sdk",
    maximumBytes: B,
    storage,
    trial,
    run: async () => ({ identity: "input", bytes: new Uint8Array(B).fill(7) }),
    verify: () => null,
    ...overrides,
  };
}

function reason(result: Awaited<ReturnType<AutoMovieCompiler["runJob"]>>): string {
  assert.ok(!result.success && result.value === null);
  assert.equal(result.errors[0]?.kind, "result");
  return result.errors[0]!.reason;
}

test("a bounded trial refuses job work at read, build, verify, publish and delivery boundaries", async () => {
  const cases: readonly {
    readonly name: string;
    readonly limits: Partial<IAutoMovieCompilerJobRequest.ILimits>;
    readonly exceeded: keyof IAutoMovieCompilerJobRequest.ILimits;
    readonly stoppedAt: string;
    readonly stores: number;
  }[] = [
    { name: "occurrences", limits: { occurrences: 0 }, exceeded: "occurrences", stoppedAt: "reading a stored job", stores: 0 },
    { name: "dependencies", limits: { dependencies: 0 }, exceeded: "dependencies", stoppedAt: "reading a stored job", stores: 0 },
    { name: "attempts", limits: { attempts: 0 }, exceeded: "attempts", stoppedAt: "building a job", stores: 0 },
    { name: "verification", limits: { traversed: B - 1 }, exceeded: "traversed", stoppedAt: "verification", stores: 0 },
    { name: "verification live", limits: { live: B }, exceeded: "live", stoppedAt: "verification", stores: 0 },
    { name: "holding", limits: { live: B - 1 }, exceeded: "live", stoppedAt: "holding bytes", stores: 0 },
    { name: "publication", limits: { traversed: B }, exceeded: "traversed", stoppedAt: "publishing a job", stores: 0 },
    { name: "delivery", limits: { traversed: 2 * B }, exceeded: "traversed", stoppedAt: "delivering a job", stores: 1 },
  ];
  for (const one of cases) {
    using compiler = new AutoMovieCompiler();
    const storage = createStorage();
    const trial = AutoMovieCompiler.createJobTrial(one.limits, "bounded");
    const result = await compiler.runJob(job(trial, storage));
    const message = reason(result);
    assert.match(message, /The compiler trial stopped at/u, one.name);
    assert.ok(message.includes(`Unresolved work includes ${one.stoppedAt}.`), `${one.name}: ${message}`);
    assert.equal(trial.usage().exceeded, one.exceeded, one.name);
    assert.equal(trial.usage().stoppedAt, one.stoppedAt, one.name);
    assert.equal(storage.calls.filter((call) => call === "store").length, one.stores, one.name);
    if (one.stores === 0) assert.equal(storage.objects.size, 0, one.name);
    else assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes]), [[...new Uint8Array(B).fill(7)]], one.name);
    assert.equal(trial.usage().live, 0, one.name);
    assert.equal(trial.usage().reserved, 0, one.name);
    assert.equal(trial.usage().incomplete, false, one.name);
  }
  using control = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({ traversed: 3 * B }, "bounded");
  const result = await control.runJob(job(trial, storage));
  assert.ok(result.success);
  assert.deepEqual(result.value.bytes, new Uint8Array(B).fill(7));
  assert.equal(trial.usage().exceeded, null);
  assert.equal(trial.usage().spent.traversed, 3 * B);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a nested job resolves its own finding while the outer job refuses acceptance", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({ attempts: 1 }, "bounded");
  let inner: Awaited<ReturnType<AutoMovieCompiler["runJob"]>> | undefined;
  const outer: IAutoMovieCompilerJobRequest = {
    name: "outer",
    identity: "outer",
    sdkIdentity: "sdk",
    maximumBytes: 4,
    storage,
    trial,
    async run() {
      inner = await compiler.runJob(job(trial, storage, {
        name: "inner",
        identity: "inner",
        maximumBytes: 4,
        run: async () => ({ identity: "inner", bytes: Uint8Array.of(1, 2, 3, 4) }),
      }));
      return { identity: "outer", bytes: Uint8Array.of(9) };
    },
    verify: () => null,
  };
  const result = await compiler.runJob(outer);
  assert.match(reason(result), /The compiler trial stopped at attempts/u);
  assert.ok(inner && !inner.success && inner.value === null);
  assert.equal(inner.errors[0]?.kind, "result");
  assert.match(inner.errors[0]!.reason, /The compiler trial stopped at attempts/u);
  assert.deepEqual(storage.calls, ["read", "read"]);
  assert.equal(trial.usage().spent.occurrences, 2);
  assert.equal(trial.usage().spent.builds, 2);
  assert.equal(trial.usage().spent.attempts, 2);
  assert.equal(trial.usage().spent.publications, 0);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);

  using plain = new AutoMovieCompiler();
  const ordinaryStorage = createStorage();
  const plainOuter: IAutoMovieCompilerJobRequest = {
    ...outer,
    storage: ordinaryStorage,
    trial: undefined,
    async run() {
      const answer = await plain.runJob(job(AutoMovieCompiler.createJobTrial(), ordinaryStorage, {
        name: "inner",
        identity: "inner",
        maximumBytes: 4,
        run: async () => ({ identity: "inner", bytes: Uint8Array.of(1, 2, 3, 4) }),
      }));
      assert.ok(answer.success);
      return { identity: "outer", bytes: Uint8Array.of(9) };
    },
  };
  const ordinary = await plain.runJob(plainOuter);
  assert.ok(ordinary.success);
  assert.deepEqual(ordinary.value.bytes, Uint8Array.of(9));
  assert.equal(ordinaryStorage.objects.size, 2);
});

test("bounded trials with distinct checkpoints serialize same-address jobs without joining", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const entered = createBarrier();
  const release = createBarrier();
  const started: string[] = [];
  const firstTrial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const secondTrial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const ask = (trial: IAutoMovieCompilerJobRequest.ITrial, id: string, hold: boolean) =>
    compiler.runJob(job(trial, storage, {
      identity: "same",
      replace: true,
      run: async () => {
        started.push(id);
        if (hold) {
          entered.release();
          await release.wait;
        }
        return { identity: "same", bytes: Uint8Array.of(id === "first" ? 1 : 2) };
      },
    }));
  const first = ask(firstTrial, "first", true);
  await entered.wait;
  const second = compiler.runJob(job(secondTrial, storage, {
    identity: "same",
    replace: true,
    run: async () => {
      started.push("second");
      return { identity: "same", bytes: Uint8Array.of(2) };
    },
  }));
  await Promise.resolve();
  assert.deepEqual(started, ["first"]);
  release.release();
  const [a, b] = await Promise.all([first, second]);
  assert.ok(a.success && b.success);
  assert.deepEqual(started, ["first", "second"]);
  assert.equal(storage.calls.filter((call) => call === "store").length, 2);
  assert.deepEqual([firstTrial.usage().spent.joins, secondTrial.usage().spent.joins], [0, 0]);
  assert.deepEqual([firstTrial.usage().live, firstTrial.usage().reserved], [0, 0]);
  assert.deepEqual([secondTrial.usage().live, secondTrial.usage().reserved], [0, 0]);

  using joined = new AutoMovieCompiler();
  const sharedStorage = createStorage();
  const sharedTrial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const sharedEntered = createBarrier();
  const sharedRelease = createBarrier();
  const sharedJob = (hold: boolean) => job(sharedTrial, sharedStorage, {
    identity: "same",
    replace: true,
    run: async () => {
      if (hold) {
        sharedEntered.release();
        await sharedRelease.wait;
      }
      return { identity: "same", bytes: Uint8Array.of(5) };
    },
  });
  const joinedFirst = joined.runJob(sharedJob(true));
  await sharedEntered.wait;
  const joinedSecond = joined.runJob(sharedJob(false));
  sharedRelease.release();
  const [joinedA, joinedB] = await Promise.all([joinedFirst, joinedSecond]);
  assert.ok(joinedA.success && joinedB.success);
  assert.equal(sharedTrial.usage().spent.joins, 1);
  assert.equal(sharedTrial.usage().spent.builds, 1);
  assert.equal(sharedTrial.usage().spent.handouts, 2);
  assert.deepEqual([sharedTrial.usage().live, sharedTrial.usage().reserved], [0, 0]);
});

test("bounded failed writers keep reservations until settlement and preserve outcomes", async () => {
  for (const outcome of ["false", "throw"] as const) {
    using compiler = new AutoMovieCompiler();
    const storage = createStorage();
    const entered = createBarrier();
    const release = createBarrier();
    const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
    const pending = compiler.runJob(job(trial, {
      ...storage,
      async store() {
        entered.release();
        await release.wait;
        if (outcome === "throw") throw new Error("disk full");
        return false;
      },
    }));
    await entered.wait;
    const during = trial.usage();
    assert.equal(during.live, 2 * B);
    assert.equal(during.reserved, B);
    release.release();
    const result = await pending;
    assert.ok(!result.success && result.value === null);
    assert.equal(result.errors[0]?.kind, outcome === "throw" ? "storage" : "stale");
    assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
    assert.equal(trial.usage().spent.publications, 1);
  }
  using observed = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({ traversed: 0 });
  const result = await observed.runJob(job(trial, storage));
  assert.ok(result.success);
  assert.deepEqual(result.value.bytes, new Uint8Array(B).fill(7));
  assert.equal(trial.usage().exceeded, "traversed");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a bounded trial refuses superseded and cancelled work without obsolete publication", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const result = await compiler.runJob(job(trial, storage, {
    async run() {
      assert.ok(compiler.add(sequence("edited")).success);
      return { identity: "input", bytes: new Uint8Array(B).fill(7) };
    },
  }));
  assert.ok(!result.success && result.value === null);
  assert.equal(result.errors[0]?.kind, "stale");
  assert.deepEqual(storage.calls, ["read"]);
  assert.equal(trial.usage().spent.publications, 0);
  assert.equal(trial.usage().spent.handouts, 0);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);

  using closing = new AutoMovieCompiler();
  const closeStorage = createStorage();
  const closeTrial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const entered = createBarrier();
  const release = createBarrier();
  const pending = closing.runJob(job(closeTrial, closeStorage, {
    async verify() {
      entered.release();
      await release.wait;
      return null;
    },
  }));
  await entered.wait;
  closing.close();
  release.release();
  const closed = await pending;
  assert.ok(!closed.success && closed.value === null);
  assert.equal(closed.errors[0]?.kind, "stale");
  assert.deepEqual(closeStorage.calls, ["read"]);
  assert.equal(closeTrial.usage().spent.publications, 0);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual([closeTrial.usage().live, closeTrial.usage().reserved], [0, 0]);
});

test("synchronous compact and handout reservations are visible while they are held", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial();
  const snapshots: { readonly bytes: number; readonly live: number; readonly handouts: number; readonly publications: number }[] = [];
  const forward: IAutoMovieCompilerJobRequest.ITrial = {
    ...trial,
    reserve(bytes, kind) {
      const release = trial.reserve(bytes, kind);
      const usage = trial.usage();
      snapshots.push({ bytes, live: usage.live, handouts: usage.spent.handouts, publications: usage.spent.publications });
      return release;
    },
  };
  const backing = Uint8Array.of(9, 7, 9);
  const result = await compiler.runJob(job(forward, storage, {
    maximumBytes: 1,
    run: async () => ({ identity: "input", bytes: backing.subarray(1, 2) }),
  }));
  assert.ok(result.success);
  assert.deepEqual(result.value.bytes, Uint8Array.of(7));
  // The compacted view holds its 3-byte backing and the 1-byte copy together.
  assert.equal(snapshots.filter((one) => one.bytes === 1 && one.live === 4).length, 1);
  // Delivery holds the candidate and the caller's 1-byte copy together.
  assert.ok(snapshots.some((one) => one.bytes === 1 && one.live === 2 && one.handouts === 1));
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.deepEqual([...storage.objects.values()].map(({ bytes }) => [...bytes]), [[7]]);
});

test("a compact refusal releases the held backing before any publication", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({ live: 3 }, "bounded");
  const backing = Uint8Array.of(9, 7, 9);
  const result = await compiler.runJob(job(trial, storage, {
    maximumBytes: 1,
    run: async () => ({ identity: "input", bytes: backing.subarray(1, 2) }),
  }));
  assert.ok(!result.success && result.value === null);
  assert.equal(result.errors[0]?.kind, "result");
  assert.match(result.errors[0]!.reason, /Unresolved work includes compacting a job payload\./u);
  assert.equal(storage.calls.includes("store"), false);
  assert.equal(trial.usage().exceeded, "live");
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
});

test("a bounded trial holds a surviving verifier reservation until settlement after caller abort", async () => {
  using compiler = new AutoMovieCompiler();
  const storage = createStorage();
  const trial = AutoMovieCompiler.createJobTrial({}, "bounded");
  const entered = createBarrier();
  const release = createBarrier();
  const abort = new AbortController();
  const jobRequest = job(trial, storage, {
    signal: abort.signal,
    async verify() {
      entered.release();
      await release.wait;
      return null;
    },
  });
  const first = compiler.runJob(jobRequest);
  const peer = compiler.runJob(job(trial, storage));
  await entered.wait;
  abort.abort();
  const cancelled = await first;
  assert.ok(!cancelled.success && cancelled.errors[0]?.kind === "stale");
  const during = trial.usage();
  assert.ok(during.live >= B);
  assert.ok(during.reserved >= B);
  release.release();
  const answer = await peer;
  assert.ok(answer.success);
  assert.deepEqual([trial.usage().live, trial.usage().reserved], [0, 0]);
  assert.equal(storage.calls.filter((call) => call === "store").length, 1);
});
