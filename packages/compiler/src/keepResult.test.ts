import type {
  IAutoMovieCompilerStorage,
  IAutoMovieDeclaration,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieError,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "./index";
import { box } from "./internal/test/box";
import { createStorage } from "./internal/test/createStorage";
import { createBarrierStaging } from "./internal/test/createBarrierStaging";
import { stillFilm } from "./internal/test/stillFilm";

/** One result of a family with an edit that reaches it. */
interface ICase {
  readonly name: string;
  readonly declared: readonly IAutoMovieDeclaration[];
  readonly edit: IAutoMovieDeclaration;
  readonly run: (compiler: AutoMovieCompiler) => IAutoMovieResult<unknown, IAutoMovieError, unknown>;
}

const yard: IAutoMovieEnvironmentDeclaration = {
  type: "environment", id: "yard",
  entries: [{
    type: "place", id: "crate", place: { offset: { x: 5, y: 0, z: 0 } },
    content: { type: "object", model: { type: "reference", target: "model", id: "box" } },
  }],
};

const CASES: readonly ICase[] = [
  {
    name: "a model, whose compiled form holds functions", declared: [box(1)], edit: box(2),
    run(compiler) {
      const compiled = compiler.model.compile("box");
      return compiled.success ? compiler.model.product(compiled.value, { type: "restExtent" }) : compiled;
    },
  },
  {
    name: "an environment", declared: [yard, box(1)], edit: box(2),
    run: (compiler) => compiler.environment.compile("yard"),
  },
  {
    // A free ball's trajectory depends on gravity. A fixed one stays in place.
    name: "a staging", declared: [createBarrierStaging()], edit: { ...createBarrierStaging(), gravity: { x: 0, y: -1.62, z: 0 } },
    run: (compiler) => compiler.staging.compile({ staging: "barrier" }),
  },
  {
    name: "a film", declared: [stillFilm(100, 0)], edit: stillFilm(100, 0, 6),
    run(compiler) {
      const film = compiler.film.prepare("film");
      return film.success ? film.value.frame(10) : film;
    },
  },
];

/** What one process gets, and how much it computed for it. */
async function keep({ name, run }: ICase, declared: readonly IAutoMovieDeclaration[], storage: IAutoMovieCompilerStorage): Promise<{
  readonly kept: Awaited<ReturnType<typeof AutoMovieCompiler.prototype.keepResult<unknown, IAutoMovieError, unknown>>>;
  readonly runs: number;
}> {
  let runs: number = 0;
  const compiler: AutoMovieCompiler = new AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") ++runs;
    },
    identity: () => ({
      productionDigest: "source", compilerDigest: "one", runtime: "node", platform: "any", architecture: "any",
    }),
  });
  try {
    assert.ok(compiler.replace(declared).success);
    return { kept: await compiler.keepResult({ key: name, run: () => run(compiler) }, storage), runs };
  } finally {
    compiler.close();
  }
}

test("keepResult retains storage warnings beside an absent answer and reports only written bytes", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler({
    identity: () => ({
      productionDigest: "source", compilerDigest: "one", runtime: "node", platform: "any", architecture: "any",
    }),
  });
  const storage: ReturnType<typeof createStorage> = createStorage();
  const missing = await compiler.keepResult(
    { key: "absent", run: () => compiler.model.compile("absent") },
    { ...storage, read: async (): Promise<never> => { throw new Error("Unavailable."); } },
  );
  assert.ok(!missing.success && missing.value === null);
  assert.deepEqual(missing.errors.map(({ kind }) => kind), ["reference"]);
  assert.deepEqual(missing.warnings?.map(({ kind }) => kind), ["storage"]);
  assert.ok(compiler.add(box(2)).success);
  for (const store of [
    async (): Promise<boolean> => false,
    async (): Promise<boolean> => { throw new Error("No space."); },
  ]) {
    const kept = await compiler.keepResult(
      { key: "box", run: () => compiler.model.compile("box") },
      { ...storage, store },
    );
    assert.ok(kept.success);
    assert.equal(kept.value.size, 0);
    assert.deepEqual(kept.warnings?.filter(({ kind }) => kind === "storage").map(({ severity }) => severity), ["warning"]);
  }
  assert.equal(storage.objects.size, 0);
});

test.each(["read", "run", "store"] as const)(
  "keepResult stops when its entry closes during %s without invalidating a sibling",
  async (phase): Promise<void> => {
    using compiler = new AutoMovieCompiler({
      identity: () => ({
        productionDigest: "source", compilerDigest: "one", runtime: "node", platform: "any", architecture: "any",
      }),
    });
    using sibling = compiler.open("drawing");
    assert.ok(sibling.add(box(2)).success);
    const storage = createStorage();
    const read = () => sibling.model.product("box", { type: "restExtent" });
    const first = read();
    assert.ok(first.success);
    using entry: AutoMovieCompiler = compiler.open("drawing");
    let calls = 0;
    let writes = 0;
    const pending = entry.keepResult({
      key: phase,
      run() {
        ++calls;
        const answer = entry.model.product("box", { type: "restExtent" });
        if (phase === "run") entry.close();
        return answer;
      },
    }, {
      ...storage,
      store() {
        ++writes;
        entry.close();
        return Promise.resolve(false);
      },
    });
    if (phase === "read") entry.close();
    const result = await pending;
    assert.equal(calls, phase === "read" ? 0 : 1);
    assert.equal(writes, phase === "store" ? 1 : 0);
    assert.ok(!result.success && result.value === null);
    assert.deepEqual(result.errors.map(({ kind }) => kind), ["stale"]);
    const reported = phase === "read" ? [] : first.warnings ?? [];
    const warnings = result.warnings ?? [];
    assert.deepEqual(warnings.slice(0, reported.length), reported);
    assert.deepEqual(
      warnings.slice(reported.length).map(({ kind }) => kind),
      phase === "store" ? ["storage"] : [],
    );
    assert.deepEqual(read(), first);
    assert.deepEqual(storage.calls, ["read"]);
    const kept = await sibling.keepResult({ key: "read", run: read }, storage);
    assert.ok(kept.success);
    assert.deepEqual(kept.value.value, first.value);
  },
);

test("keepResult invalidates the session on a bundle change during a read and recovers in a fresh session", async () => {
  let compilerDigest = "first";
  const identity = () => ({ productionDigest: "source", compilerDigest, runtime: "node", platform: "any", architecture: "any" });
  using compiler = new AutoMovieCompiler({ identity });
  assert.ok(compiler.add(box()).success);
  const storage = createStorage();
  let runs = 0;
  const request = {
    key: "extent",
    run() {
      ++runs;
      return compiler.model.product("box", { type: "restExtent" });
    },
  };
  const result = await compiler.keepResult(request, {
    ...storage,
    async read(address) {
      const answer = await storage.read(address);
      compilerDigest = "second";
      return answer;
    },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["stale"]);
  assert.equal(runs, 0);
  assert.deepEqual(storage.calls, ["read"]);
  compilerDigest = "first";
  const restored = await compiler.keepResult(request, storage);
  assert.ok(!restored.success);
  assert.deepEqual(restored.errors.map(({ kind }) => kind), ["stale"]);
  assert.equal(runs, 0);
  assert.deepEqual(storage.calls, ["read"]);
  using fresh = new AutoMovieCompiler({ identity });
  assert.ok(fresh.add(box()).success);
  const recovered = await fresh.keepResult({
    key: request.key,
    run() {
      ++runs;
      return fresh.model.product("box", { type: "restExtent" });
    },
  }, storage);
  assert.ok(recovered.success);
  assert.equal(runs, 1);
  assert.deepEqual(recovered.value.value, fresh.model.product("box", { type: "restExtent" }).value);
});

test("keepResult detects an edit inside the callback before publishing any answer", async (): Promise<void> => {
  using compiler: AutoMovieCompiler = new AutoMovieCompiler({
    identity: () => ({
      productionDigest: "source", compilerDigest: "one", runtime: "node", platform: "any", architecture: "any",
    }),
  });
  const storage: ReturnType<typeof createStorage> = createStorage();
  let calls: number = 0;
  const result = await compiler.keepResult({
    key: "changed",
    run() {
      ++calls;
      const missing = compiler.model.compile("box");
      assert.ok(compiler.add(box()).success);
      return missing;
    },
  }, storage);
  assert.ok(!result.success && result.value === null);
  assert.deepEqual(result.errors.map(({ kind }) => kind), ["reference", "stale"]);
  assert.equal(calls, 1);
  assert.deepEqual(storage.calls, ["read"]);
  assert.ok(compiler.model.compile("box").success);
});

describe("One way keeps the result of every family", (): void => {
  for (const one of CASES)
    test(one.name, async (): Promise<void> => {
      const storage: ReturnType<typeof createStorage> = createStorage();
      const first = await keep(one, one.declared, storage);
      const next = await keep(one, one.declared, storage);
      assert.ok(first.kept.success && next.kept.success);
      assert.deepEqual([first.kept.value.type, next.kept.value.type], ["rebuilt", "restored"]);
      assert.deepEqual(next.kept.value.value, first.kept.value.value);
      assert.ok(next.runs < first.runs, `${next.runs} of ${first.runs} computations ran again`);
      assert.deepEqual(storage.calls, ["read", "store", "read"]);
      const edited = await keep(one, [...one.declared.filter(({ id }) => id !== one.edit.id), one.edit], storage);
      assert.ok(edited.kept.success);
      assert.equal(edited.kept.value.type, "rebuilt");
      assert.notDeepEqual(edited.kept.value.value, first.kept.value.value);
    });

  test("what is wrong with a result comes back in every process", async (): Promise<void> => {
    const storage: ReturnType<typeof createStorage> = createStorage();
    const environment: ICase = CASES[1]!;
    for (let i: number = 0; i < 2; ++i) {
      const { kept } = await keep(environment, [yard], storage);
      assert.ok(!kept.success);
      assert.deepEqual(kept.errors.map((error) => error.domain === "compiler" && error.kind), ["reference"]);
    }
  });
});
