import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerMotion,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmFrameClock,
  IAutoMovieModelProducts,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieResult,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { test } from "vitest";

import type {
  AutoMovieCompiler,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerPin,
  IAutoMovieCompilerStorage,
} from "./index";
import { rootKey } from "./internal/records/inputs/rootKey";
import { DECLARATION_KINDS } from "./internal/session/DECLARATION_KINDS";
import type { IServices, ISession, IView } from "./internal/session";
import { box } from "./internal/test/box";
import { filmSequence } from "./internal/test/filmSequence";
import { program } from "./internal/test/program";
import { ringBones } from "./internal/test/ringBones";

function width(model: IAutoMovieCompilerModel): number {
  const extent: IAutoMovieResult<IAutoMovieModelProducts.IExtent, IAutoMovieCompilerFinding, IAutoMovieModelProducts.IExtent | null> =
    model.product("box", { type: "restExtent" });
  assert.ok(extent.success);
  return extent.value.max.x - extent.value.min.x;
}

function stage(): IAutoMovieEnvironmentDeclaration {
  const location: IAutoMovieEnvironmentDeclaration["location"] = { file: "stage.ts", line: 1, column: 1 };
  return {
    type: "environment", id: "stage", location,
    entries: [{
      type: "place", id: "crate", location,
      place: { offset: { x: 5, y: 0, z: 0 } },
      content: { type: "object", model: { type: "reference", target: "model", id: "box", location } },
    }],
  };
}

function placedWidth(environment: AutoMovieCompiler["environment"]): number {
  const result: ReturnType<typeof environment.compile> = environment.compile("stage");
  assert.ok(result.success);
  const bounds: IAutoMovieWorldBounds | null | undefined = result.value.placements[0]?.bounds;
  assert.ok(bounds);
  return bounds.max.x - bounds.min.x;
}

test("open independent entries and retain a source across a refused batch and live edits", async (): Promise<void> => {
  const start: number = performance.now();
  const sdk: typeof import("./index") = await import("./index");
  const imported: number = performance.now();
  const events: IAutoMovieCompilerExecution[] = [];
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
    observe(event: IAutoMovieCompilerExecution): void { events.push(event); },
  });
  assert.equal(events.length, 0);
  assert.equal(compiler.add(box()).value, true);
  const ready: number = performance.now();
  assert.equal(width(compiler.model), 1);
  console.info({ importMs: imported - start, setupMs: ready - imported, firstModelMs: performance.now() - ready });
  const other: AutoMovieCompiler = compiler.open("second");
  assert.equal(other.add(box(4)).value, true);
  const pin: IAutoMovieCompilerPin = compiler.pin();
  assert.equal(compiler.edit({ update: [box(3)], remove: [{ type: "program", id: "missing" }] }).success, false);
  assert.equal(width(compiler.model), 3);
  assert.equal(compiler.update(box(2)).value, true);
  assert.equal(width(pin.model), 1);
  assert.equal(width(compiler.model), 2);
  assert.equal(width(other.model), 4);
  pin.release();
  const stale: IAutoMovieResult<IAutoMovieModelProducts.IExtent, IAutoMovieCompilerFinding, IAutoMovieModelProducts.IExtent | null> =
    pin.model.product("box", { type: "restExtent" });
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  assert.equal(compiler.replace([]).value, true);
  assert.ok(!compiler.model.product("box", { type: "restExtent" }).success);
  assert.equal(width(other.model), 4);
  compiler.close();
  const expired: ReturnType<IAutoMovieCompilerMotion["author"]["program"]> = pin.motion.author.program(program("late"));
  assert.ok(!expired.success);
  assert.equal(expired.errors[0].kind, "stale");
});

test("an edit reuses a stable placement, expires a refusal and leaves the pin unchanged", async () => {
  const { AutoMovieCompiler } = await import("./index");
  const runs: string[] = [];
  const compiler = new AutoMovieCompiler({ observe(event) {
    if (event.type === "execute") runs.push(event.name);
  } });
  try {
    assert.ok(compiler.add(stage()).success);
    const missing = compiler.environment.compile("stage");
    assert.ok(!missing.success && missing.errors[0].kind === "reference");
    const pin = compiler.pin();
    try {
      assert.ok(compiler.add(box(3)).success);
      assert.equal(placedWidth(compiler.environment), 3);
      runs.length = 0;
      assert.ok(compiler.add(program("unrelated")).success);
      assert.equal(placedWidth(compiler.environment), 3);
      assert.deepEqual(runs, []);
      assert.ok(compiler.update(box(7)).success);
      assert.equal(placedWidth(compiler.environment), 7);
      assert.ok(runs.length);
      assert.deepEqual(pin.environment.compile("stage"), missing);
      const fresh = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.replace([stage(), box(7), program("unrelated")]).success);
        assert.deepEqual(compiler.environment.compile("stage"), fresh.environment.compile("stage"));
      } finally {
        fresh.close();
      }
    } finally {
      pin.release();
    }
  } finally {
    compiler.close();
  }
});

test("inline placements share one source index across model demands and see edits", async () => {
  const { createSession } = await import("./internal/session");
  const { productionServices } = await import("./internal/session/productionServices");
  const bindings: string[] = [];
  const session: ISession = createSession({
    observe(event) {
      if (event.name === "model.bind" && (event.type === "execute" || event.type === "reuse")) bindings.push(event.type);
    },
  }, productionServices);
  const db = session.database;
  const view = session.open("");
  const other = program("unrelated");
  const original = stage();
  const entry = original.entries[0];
  assert.ok(entry.type === "place");
  const scene: IAutoMovieEnvironmentDeclaration = {
    ...original,
    entries: Array.from({ length: 32 }, (_, i) => ({
      ...entry, id: "crate" + i, place: { offset: { x: i * 5, y: 0, z: 0 } },
    })),
  };
  try {
    assert.ok(db.submit("", [box(), other]).success);
    const root = db.snapshot("")!.roots.get(rootKey(DECLARATION_KINDS, other))!;
    const bytes = root.bytes;
    let visits = 0;
    Object.defineProperty(root, "bytes", { get() { ++visits; return bytes; } });
    // After the edit the test of the older publication binds anew, and the demand is then served from it.
    for (const [size, expected] of [[1, ["execute"]], [3, ["execute", "reuse"]]] as const) {
      if (size !== 1) assert.ok(db.submit("", { update: [box(size)] }).success);
      visits = 0;
      bindings.length = 0;
      const result = view.environment.compile(scene);
      assert.ok(result.success);
      assert.equal(result.value.placements.length, scene.entries.length);
      for (const { bounds } of result.value.placements) {
        assert.ok(bounds);
        assert.equal(bounds.max.x - bounds.min.x, size);
      }
      assert.ok(visits <= 1, `An unrelated source was visited ${visits} times`);
      assert.deepEqual(bindings, expected);
    }
    bindings.length = 0;
    const seeded = view.environment.compile({ ...scene, seed: 123 });
    assert.ok(seeded.success);
    assert.equal(bindings.length, scene.entries.length);
    const scoped = view.environment.compile({
      ...original,
      entries: [entry, { ...entry, id: "local", place: { offset: { x: 10, y: 0, z: 0 } },
        content: { type: "object", model: box(2) } }],
    });
    assert.ok(scoped.success);
    assert.deepEqual(scoped.value.placements.map(({ bounds }) => {
      assert.ok(bounds);
      return bounds.max.x - bounds.min.x;
    }), [3, 2]);
  } finally {
    db.close();
  }
});

test("edits refuse a changed bundle and a closed entry", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  let compilerDigest: string = "initial";
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
    identity: (): IAutoMovieCompilerStorage.IIdentity => ({
      compilerDigest, productionDigest: "source", runtime: "node", platform: "win32", architecture: "x64",
    }),
  }).open("scene");
  assert.ok(compiler.add(box()).success);
  compilerDigest = "changed";
  for (const result of [compiler.update(box(2)), compiler.replace([])]) {
    assert.ok(!result.success);
    assert.equal(result.value, null);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.value]), [["stale", "scene"]]);
  }
});

test("reject detached data and symbols at their source without replacing the accepted model", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler();
  assert.ok(compiler.add(box()).success);
  const data: Uint8Array = new Uint8Array(4);
  structuredClone(data, { transfer: [data.buffer] });
  const next: ReturnType<typeof box> & { payload: unknown[] } = {
    ...box(2), payload: [data, data.buffer, Symbol("value"), (): number => 3],
  };
  const result: ReturnType<typeof compiler.update> = compiler.update(next);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [error.kind, error.path, error.sources]), [
    ["unsupported", "$.update[0].payload[0]", [next.location]],
    ["unsupported", "$.update[0].payload[1]", [next.location]],
    ["unsupported", "$.update[0].payload[2]", [next.location]],
    ["function", "$.update[0].payload[3]", [next.location]],
  ]);
  assert.equal(width(compiler.model), 1);
  compiler.close();
});

test("inline admission refuses symbols before content encoding", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler();
  const input: ReturnType<typeof box> & { payload: symbol } = { ...box(), payload: Symbol() };
  const result: ReturnType<IAutoMovieCompilerModel["product"]> =
    compiler.model.product(input, { type: "restExtent" });
  assert.ok(!result.success);
  assert.equal(result.errors[0].kind, "unsupported");
  assert.deepEqual(result.errors[0].sources, [input.location]);
  compiler.close();
});

test("share Human sections across entries while isolating writable results and released pins", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const executions: string[] = [];
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  const pin: IAutoMovieCompilerPin = compiler.pin();
  const other: AutoMovieCompiler = compiler.open("other");
  const bones: ReturnType<typeof ringBones> = ringBones();
  const first: ReturnType<IAutoMovieCompilerModel["rings"]> = pin.model.rings(bones);
  assert.ok(first.success);
  const hand: IAutoMovieResolveHumanoidRingModules.IModule | undefined =
    first.value.modules.find((item) => item.bone === "leftHand");
  assert.ok(hand && hand.rings.length);
  hand.rings.length = 0;
  bones[0]!.radius = 0;
  const invalid: ReturnType<IAutoMovieCompilerModel["rings"]> = other.model.rings(bones);
  assert.ok(!invalid.success);
  assert.equal(invalid.errors[0].kind, "range");
  assert.deepEqual(invalid.errors[0].segments, ["bones", 0]);
  pin.release();
  const stale: ReturnType<IAutoMovieCompilerModel["rings"]> = pin.model.rings(ringBones());
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  const repeated: ReturnType<IAutoMovieCompilerModel["rings"]> = other.model.rings(ringBones());
  assert.ok(repeated.success);
  assert.ok(repeated.value.modules.find((item) => item.bone === "leftHand")?.rings.length);
  assert.deepEqual(executions, ["human.rings", "human.rings"]);
  compiler.close();
});

test("request environment, motion and film independently through the public root", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler();
  assert.ok(compiler.environment.compile({
    type: "environment", id: "empty", entries: [], location: program("empty").location,
  }).success);
  assert.ok(!compiler.environment.compile("empty").success);
  assert.ok(compiler.motion.author.program(program("local")).success);
  assert.ok(!compiler.motion.author.program("local").success);
  const clock: IAutoMovieFilmFrameClock = compiler.film.clock;
  const rate: ReturnType<typeof clock.rate> = clock.rate([48000, 2002]);
  assert.ok(rate.success);
  assert.equal(clock.ticksPerFrame([1, 24000], rate.value).value, 1001);
  assert.equal(clock.frame(3003, 1001).value, 3);
  assert.ok(!clock.frame(3004, 1001).success);
  compiler.close();
});

test("the request-scoped observer sees only actual placements with completion timing across reads, edits and refusals", async () => {
  const sdk = await import("./index");
  const events: { name: string; closed: boolean }[] = [];
  const compiler = new sdk.AutoMovieCompiler({
    observe(event, onComplete) {
      if (event.type === "service" && event.name.startsWith("motion.action.")) {
        const record = { name: event.name, closed: false };
        events.push(record);
        onComplete?.(() => { record.closed = true; });
      }
    },
  });
  const { location } = program("signal");
  function scene(end: number, bound?: number): IAutoMovieMotionPerformance {
    return {
      type: "performance", id: "scene", location,
      performers: [{
        id: "box", location, source: { type: "spawn", subject: box(), frame: {
          position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } },
        actions: [{
          id: "call", location, bindings: [], program: {
            ...program("signal"), parameters: [{ type: "seconds", name: "t", clock: "film", default: end }],
            commands: [{ type: "emit", id: "event", location, name: "tick", instant: "t" }], outputs: ["event"],
          },
          ...(bound !== undefined && { duration: { policy: "exact", seconds: bound } }),
        }],
      }],
    };
  }
  function check(count: number): void {
    assert.equal(events.length, count);
    for (const event of events) {
      assert.equal(event.name, "motion.action.box.call");
      assert.equal(event.closed, true);
    }
    events.length = 0;
  }
  try {
    assert.ok(compiler.add(scene(1)).success);
    const first = compiler.motion.author.prepare("scene");
    assert.ok(first.success);
    assert.equal(first.value.interval.end, 1);
    check(1);
    assert.ok(compiler.add(program("other")).success);
    assert.ok(compiler.motion.author.prepare("scene").success);
    assert.ok(first.value.read({ filmSecond: 0.5 }).success);
    check(0);
    assert.ok(compiler.update(scene(2, 1)).success);
    const refused = compiler.motion.author.prepare("scene");
    assert.ok(!refused.success && refused.errors.some((issue) => issue.kind === "timing"));
    check(1);
    assert.ok(!compiler.motion.author.prepare("scene").success);
    check(0);
    assert.ok(compiler.update(scene(2)).success);
    const updated = compiler.motion.author.prepare("scene");
    assert.ok(updated.success);
    assert.equal(updated.value.interval.end, 2);
    assert.equal(first.value.interval.end, 1);
    check(1);
  } finally {
    compiler.close();
  }
});

test("rebind an archived performance in another session and retain readers after close", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const files: Map<string, IAutoMovieCompilerStorage.IStored> = new Map();
  const storage: IAutoMovieCompilerStorage = {
    async read(address: string): Promise<IAutoMovieCompilerStorage.IStored | null> {
      return files.get(address) ?? null;
    },
    async store(write: IAutoMovieCompilerStorage.IWrite): Promise<boolean> {
      assert.equal(write.expected, null);
      files.set(write.address, { generation: "1", bytes: write.bytes, size: write.bytes.length });
      return true;
    },
  };
  const readers: IAutoMoviePerformanceReader[] = [];
  const executions: string[] = [];
  for (const expected of ["rebuilt", "restored"]) {
    const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
      identity: (): IAutoMovieCompilerStorage.IIdentity => ({
        compilerDigest: "sdk", productionDigest: "source", runtime: "node", platform: "win32", architecture: "x64",
      }),
      observe(event: IAutoMovieCompilerExecution): void {
        if (event.type === "execute") executions.push(event.name);
      },
    });
    assert.ok(compiler.add({
      type: "performance", id: "empty", location: program("empty").location, performers: [],
    }).success);
    const receipt: Awaited<ReturnType<AutoMovieCompiler["archive"]>> =
      await compiler.archive({ target: "performance", id: "empty" }, storage);
    assert.equal(receipt.value?.type, expected);
    const prepared: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = compiler.motion.author.prepare("empty");
    assert.ok(prepared.success);
    readers.push(prepared.value);
    assert.ok(compiler.remove("performance", "empty").success);
    compiler.close();
  }
  assert.deepEqual(executions, ["motion.performance"]);
  const instants: IAutoMoviePerformanceReader.IInstant[] = [
    { filmSecond: 0 }, { filmSecond: -1 }, { filmSecond: 0 },
  ];
  for (const reader of readers) {
    const samples: ReturnType<typeof reader.batch> = reader.batch(instants);
    assert.deepEqual(samples.map((sample) => sample.success), [true, false, true]);
    assert.deepEqual(samples, instants.map((instant) => reader.read(instant)));
  }
  assert.deepEqual(executions, ["motion.performance"]);
});

test("model and motion leave the film registry untouched until first film use", async (): Promise<void> => {
  const { createSession } = await import("./internal/session");
  const { productionServices } = await import("./internal/session/productionServices");
  let installs: number = 0;
  const executions: string[] = [];
  const session: ISession = createSession({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "execute" || event.type === "service") executions.push(event.name);
    },
  }, {
    ...productionServices,
    film(registry: IAutoMovieCompilerRegistry): ReturnType<IServices["film"]> {
      ++installs;
      return productionServices.film(registry);
    },
  });
  const view: IView = session.open("scene");
  assert.equal(session.database.store.queries.size, 0);
  session.database.submit("scene", [box(), program("p")]);
  assert.equal(width(view.model), 1);
  assert.ok(view.motion.author.program("p").success);
  assert.equal(installs, 0);
  assert.deepEqual([...session.database.store.queries.keys(), ...executions]
    .filter((name: string): boolean => /^(film|human)[./]/u.test(name)), []);
  assert.ok(view.film.clock.rate(24).success);
  assert.ok(session.open("another").film.clock.rate(30).success);
  assert.equal(installs, 1);
  session.database.close();
});

test("standalone model and environment compilers isolate declarations, edits and closure", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const executions: string[] = [];
  const model = new sdk.AutoMovieCompilerModel({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "execute") executions.push(event.name);
    },
  });
  const environment = new sdk.AutoMovieCompilerEnvironment();
  try {
    assert.equal(model.add(box(2)).value, true);
    assert.equal(executions.length, 0);
    assert.equal(width(model), 2);
    assert.ok(executions.includes("model.product"));
    assert.ok(executions.every((name: string): boolean => name.startsWith("model.")));
    assert.equal(environment.add(stage()).value, true);
    const missing = environment.compile("stage");
    assert.ok(!missing.success);
    assert.equal(missing.errors[0].kind, "reference");
    assert.equal(environment.add(box(4)).value, true);
    assert.equal(placedWidth(environment), 4);
    model.close();
    const stale = model.product("box", { type: "restExtent" });
    assert.ok(!stale.success);
    assert.equal(stale.errors[0].kind, "stale");
    assert.equal(environment.update(box(8)).value, true);
    assert.equal(placedWidth(environment), 8);
    assert.equal(environment.remove("model", "box").value, true);
    assert.ok(!environment.compile("stage").success);
  } finally {
    model.close();
    environment.close();
  }
});

test("equal model keys do not transfer publication ownership between standalone sessions", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const first = new sdk.AutoMovieCompilerModel();
  const second = new sdk.AutoMovieCompilerModel();
  try {
    assert.equal(first.add(box(2)).value, true);
    assert.equal(second.add(box(2)).value, true);
    const pin: IAutoMovieCompilerPin = first.pin();
    try {
      const original = pin.model.compile("box");
      const independent = second.compile("box");
      assert.ok(original.success && independent.success);
      assert.equal(original.value.key, independent.value.key);
      const foreign = second.product(original.value, { type: "restExtent" });
      assert.ok(!foreign.success);
      assert.equal(foreign.errors[0].kind, "reference");
      assert.equal(foreign.errors[0].producer, "model.publication");

      assert.equal(first.update(box(4)).value, true);
      assert.equal(width(first), 4);
      assert.equal(width(pin.model), 2);
      const retained = first.product(original.value, { type: "restExtent" });
      assert.ok(retained.success);
      assert.equal(retained.value.max.x - retained.value.min.x, 2);
      first.close();
      const expired = pin.model.compile("box");
      assert.ok(!expired.success);
      assert.equal(expired.errors[0].kind, "stale");
      const live = second.product(independent.value, { type: "restExtent" });
      assert.ok(live.success);
      assert.equal(live.value.max.x - live.value.min.x, 2);
    } finally {
      pin.release();
    }
  } finally {
    first.close();
    second.close();
  }
});

test("motion binding locates a refused window at each inline performance use", async (): Promise<void> => {
  const { AutoMovieCompilerMotion } = await import("./index");
  const motion = new AutoMovieCompilerMotion();
  try {
    for (const line of [7, 21, 7]) {
      const location = program("empty", undefined, line).location;
      const result = motion.author.prepare({ type: "performance", id: "empty", location, performers: [] },
        { interval: { start: 0, end: 1 } });
      assert.ok(!result.success);
      const error = result.errors[0];
      assert.ok(error?.domain === "compiler");
      assert.equal(error.producer, "motion.window");
      assert.equal(error.path, "$");
      assert.deepEqual(error.sources, [location]);
    }
  } finally {
    motion.close();
  }
});

test("standalone motion and film readers outlive their own compiler sessions", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const motion = new sdk.AutoMovieCompilerMotion();
  const film = new sdk.AutoMovieCompilerFilm();
  try {
    assert.equal(motion.replace([{
      type: "performance", id: "empty", location: program("empty").location, performers: [],
    }]).value, true);
    const performance = motion.author.prepare("empty");
    assert.ok(performance.success);
    motion.close();
    const stale = motion.author.prepare("empty");
    assert.ok(!stale.success);
    assert.equal(stale.errors[0].kind, "stale");
    assert.ok(performance.value.read({ filmSecond: 0 }).success);
    assert.ok(!performance.value.read({ filmSecond: -1 }).success);
    assert.equal(film.edit({ add: [filmSequence(100, 0)] }).value, true);
    const playback = film.prepare("film");
    assert.ok(playback.success);
    film.close();
    const expired = film.prepare("film");
    assert.ok(!expired.success);
    assert.equal(expired.errors[0].kind, "stale");
    // Two seconds at 24 fps include frame 47 and exclude frame 48.
    assert.ok(playback.value.frame(47).success);
    assert.ok(!playback.value.frame(48).success);
  } finally {
    motion.close();
    film.close();
  }
});

test("a film plays a performance that has a prop", async (): Promise<void> => {
  const { AutoMovieCompilerFilm } = await import("./index");
  const film = new AutoMovieCompilerFilm();
  try {
    const sequence = filmSequence(100, 0);
    const [entry] = sequence.entries;
    assert.ok(entry?.type === "play" && entry.shot.type === "shot");
    const { shot } = entry;
    assert.ok(shot.scene.type === "scene" && "performance" in shot.scene && shot.scene.performance.type === "performance");
    const { location, performance } = shot.scene;
    const production = film.prepare({ ...sequence, entries: [{ ...entry, shot: { ...shot, scene: { ...shot.scene, performance: {
      ...performance,
      props: [{
        id: "crate", location, points: {},
        frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    } } } }] });
    assert.ok(production.success);
    assert.ok(production.value.frame(0).success);
  } finally {
    film.close();
  }
});

test("root family instances share one lazy registry and borrow their entry lifetime", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const root = new sdk.AutoMovieCompiler();
  try {
    const { model, environment, motion, film } = root;
    assert.ok(model instanceof sdk.AutoMovieCompilerModel);
    assert.ok(environment instanceof sdk.AutoMovieCompilerEnvironment);
    assert.ok(motion instanceof sdk.AutoMovieCompilerMotion);
    assert.ok(film instanceof sdk.AutoMovieCompilerFilm);
    assert.equal(root.model, model);
    assert.equal(root.environment, environment);
    assert.equal(root.motion, motion);
    assert.equal(root.film, film);
    const other = root.open("other");
    assert.notEqual(other.model, model);
    assert.equal(root.replace([box(2), stage(), program("wait"), filmSequence(100, 0)]).value, true);
    const queries = root["session"].database.store.queries;
    assert.equal(queries.size, 0);
    assert.equal(width(model), 2);
    assert.ok(queries.has("model.product"));
    // The model installer also owns the shared pattern-cut query.
    assert.ok([...queries.keys()].every((name: string): boolean =>
      name.startsWith("model.") || name === "garment.cut"));
    assert.equal(placedWidth(environment), 2);
    assert.ok(queries.has("environment.layout"));
    assert.equal(model.update(box(4)).value, true);
    model.close();
    assert.equal(placedWidth(environment), 4);
    assert.ok(!other.model.compile("box").success);
    assert.ok(motion.author.program("wait").success);
    assert.ok(queries.has("motion.program"));
    assert.ok(![...queries.keys()].some((name: string): boolean => name.startsWith("film.")));
    assert.ok(film.prepare("film").success);
    assert.ok(queries.has("film.projection"));
    root.close();
    assert.equal(queries.size, 0);
    const stale = environment.compile("stage");
    assert.ok(!stale.success);
    assert.equal(stale.errors[0].kind, "stale");
    assert.ok(!other.add(box()).success);
  } finally {
    root.close();
  }
});
