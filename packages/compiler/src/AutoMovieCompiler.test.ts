import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerModel,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieFilmFrameClock,
  IAutoMovieModelDeclaration,
  IAutoMovieModelProducts,
  IAutoMovieResult,
  IAutoMovieShot,
  IAutoMovieStaging,
  IAutoMovieWorldBounds,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type {
  AutoMovieCompiler,
  IAutoMovieCompilerExecution,
  IAutoMovieCompilerPin,
  IAutoMovieCompilerStorage,
} from "./index";
import { rootKey } from "./internal/records/inputs/rootKey";
import { DECLARATION_KINDS } from "./internal/test/DECLARATION_KINDS";
import type { ISession, IView } from "./internal/session";
import { box } from "./internal/test/box";
import { countInstalls } from "./internal/test/countInstalls";
import { createBarrierStaging } from "./internal/test/createBarrierStaging";
import { cubeModel } from "./internal/test/saloonRooms";
import { stillBall } from "./internal/test/stillBall";
import { stillFilm } from "./internal/test/stillFilm";

interface ITestArchwayContent {
  readonly type: "archway";
  readonly spanHeight: number;
  readonly finish?: { readonly color: string; readonly roughness?: number };
}

declare module "@automovie/interface" {
  interface IAutoMovieEnvironmentContents {
    readonly archway: ITestArchwayContent;
  }
}

/** A declaration that nothing else in these tests names. */
function other(id: string): IAutoMovieModelDeclaration {
  return { ...box(), id };
}

function width(model: IAutoMovieCompilerModel): number {
  const extent: IAutoMovieResult<IAutoMovieModelProducts.IExtent, IAutoMovieCompilerFinding, IAutoMovieModelProducts.IExtent | null> =
    model.product("box", { type: "restExtent" });
  assert.ok(extent.success);
  return extent.value.max.x - extent.value.min.x;
}

function stage(): IAutoMovieEnvironmentDeclaration {
  return {
    type: "environment", id: "stage",
    entries: [{
      type: "place", id: "crate",
      place: { offset: { x: 5, y: 0, z: 0 } },
      content: { type: "object", model: { type: "reference", target: "model", id: "box" } },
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
  const sdk: typeof import("./index") = await import("./index");
  const events: IAutoMovieCompilerExecution[] = [];
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
    observe(event: IAutoMovieCompilerExecution): void { events.push(event); },
  });
  assert.equal(events.length, 0);
  assert.equal(compiler.add(box()).value, true);
  assert.equal(width(compiler.model), 1);
  const other: AutoMovieCompiler = compiler.open("second");
  assert.equal(other.add(box(4)).value, true);
  const pin: IAutoMovieCompilerPin = compiler.pin();
  assert.equal(compiler.edit({ update: [box(3)], remove: [{ type: "model", id: "missing" }] }).success, false);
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
  const expired: ReturnType<IAutoMovieCompilerPin["staging"]["compile"]> = pin.staging.compile({ staging: stillBall("late") });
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
      assert.ok(compiler.add(other("unrelated")).success);
      assert.equal(placedWidth(compiler.environment), 3);
      assert.deepEqual(runs, []);
      assert.ok(compiler.update(box(7)).success);
      assert.equal(placedWidth(compiler.environment), 7);
      assert.ok(runs.length);
      assert.deepEqual(pin.environment.compile("stage"), missing);
      const fresh = new AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.replace([stage(), box(7), other("unrelated")]).success);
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

test("a part space reaches environment and film with literal paths across model edits", async () => {
  const { AutoMovieCompiler } = await import("./index");
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) { if (type === "execute") runs.push(name); },
  });
  const frame = (x: number) => ({ xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] }) as const;
  const use = { part: { type: "reference", target: "part-model", id: "kit" } } as const;
  const yard: IAutoMovieEnvironmentDeclaration = {
    ...stage(),
    frame: { position: { x: 8, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    space: {
      type: "space", id: "yard",
      places: [{ name: "rack/box", frame: frame(-4), use }],
      children: [{
        name: "rack", frame: frame(1),
        space: { type: "space", id: "module", places: [{ name: "box", frame: frame(1), use }] },
      }],
    },
  };
  const [play] = stillFilm(100, 0).entries;
  assert.ok(play?.type === "play" && play.shot.type === "shot" && play.shot.scene.type === "scene");
  const shot: IAutoMovieShot = {
    ...play.shot,
    scene: { ...play.shot.scene, environment: { type: "reference", target: "environment", id: "stage" } },
  };
  const check = (owner: AutoMovieCompiler | IAutoMovieCompilerPin, size: number): void => {
    const built = owner.environment.compile("stage");
    assert.ok(built.success, JSON.stringify(built.success ? [] : built.errors));
    const placed = built.value.placements;
    assert.deepEqual(placed.map(({ path, frame, bounds }) => {
      assert.ok(bounds);
      return [path, frame.position.x, bounds.max.x - bounds.min.x];
    }), [[["rack/box"], 4, size], [["rack", "box"], 10, size], [["crate"], 13, 1]]);
    assert.deepEqual(placed.map(({ id }) => id), ["stage/rack%2Fbox", "stage/rack/box", "stage/crate"]);
    for (const { model } of placed.slice(0, 2)) {
      assert.ok(model);
      const extent = owner.model.product(model, { type: "restExtent" });
      assert.ok(extent.success);
      assert.equal(extent.value.max.x - extent.value.min.x, size);
    }
    const view = owner.film.view(shot, 0);
    assert.ok(view.success, JSON.stringify(view.success ? [] : view.errors));
    assert.deepEqual(view.value.environment, built.value);
    assert.deepEqual(view.value.draws.map(({ placement }) => placement), placed.map(({ id }) => id));
  };
  assert.ok(compiler.replace([box(), yard, cubeModel("kit", 0.25)]).success);
  const pin = compiler.pin();
  try {
    check(compiler, 0.25);
    assert.equal(runs.splice(0).filter((name) => name === "partModel.space").length, 1);
    assert.ok(compiler.add(other("unused")).success);
    check(compiler, 0.25);
    assert.deepEqual(runs.splice(0), []);
    assert.ok(compiler.update(cubeModel("kit", 0.5)).success);
    check(compiler, 0.5);
    assert.equal(runs.splice(0).filter((name) => name === "partModel.space").length, 1);
    check(pin, 0.25);
    using cold = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(cold.replace([box(), yard, cubeModel("kit", 0.5), other("unused")]).success);
    assert.deepEqual(compiler.environment.compile("stage"), cold.environment.compile("stage"));
    assert.ok(compiler.remove("part-model", "kit").success);
    assert.ok(cold.remove("part-model", "kit").success);
    const missing = compiler.environment.compile("stage");
    assert.ok(!missing.success);
    assert.deepEqual(missing, cold.environment.compile("stage"));
    check(pin, 0.25);
  } finally {
    pin.release();
  }
});

test("an environment builds the entries of the option that is chosen, and tells a choice that nobody made", async () => {
  const { AutoMovieCompiler } = await import("./index");
  const compiler = new AutoMovieCompiler();
  try {
    assert.ok(compiler.add(box()).success);
    const [entry] = stage().entries;
    assert.ok(entry?.type === "place");
    const stop = (option: string, x: number, axis: string = "line"): typeof entry =>
      ({ ...entry, id: "stop", when: { axis, option }, place: { offset: { x, y: 0, z: 0 } } });
    const yard = (line: string, ...more: readonly (typeof entry)[]): IAutoMovieEnvironmentDeclaration =>
      ({ ...stage(), choices: { line }, entries: [stop("tram", 5), stop("taxi", 20), ...more] });
    const placed = (result: ReturnType<typeof compiler.environment.compile>): readonly number[] =>
      result.value!.placements.map(({ bounds }) => (bounds!.min.x + bounds!.max.x) / 2);
    for (const [line, x] of [["tram", 5], ["taxi", 20]] as const) {
      const built = compiler.environment.compile(yard(line));
      assert.ok(built.success);
      assert.deepEqual(placed(built), [x]);
    }
    const unasked = compiler.environment.compile(yard("tram", { ...stop("rain", 40, "weather"), id: "shelter" }));
    assert.ok(!unasked.success);
    assert.deepEqual(unasked.errors.map(({ kind, segments }) => [kind, segments]),
      [["reference", ["entries", 2, "when", "axis"]]]);
    assert.deepEqual(placed(unasked), [5]);
    const twice = compiler.environment.compile(yard("tram", stop("tram", 40)));
    assert.ok(!twice.success);
    assert.deepEqual(placed(twice), [5]);
  } finally {
    compiler.close();
  }
});

test("inline placements share one source index across model demands and see edits", async () => {
  const { createSession } = await import("./internal/session");
  const { productionServices } = await import("./internal/session/productionServices");
  let runs: number = 0;
  const session: ISession = createSession({
    observe(event) {
      if (event.type === "execute") ++runs;
    },
  }, productionServices);
  const db = session.database;
  const view = session.open("");
  const beside = other("unrelated");
  const original = stage();
  const entry = original.entries[0];
  assert.ok(entry.type === "place");
  const sceneOf = (id: string, length: number): IAutoMovieEnvironmentDeclaration => ({
    ...original,
    id,
    entries: Array.from({ length }, (_, i) => ({
      ...entry, id: "crate" + i, place: { offset: { x: i * 5, y: 0, z: 0 } },
    })),
  });
  const scene: IAutoMovieEnvironmentDeclaration = sceneOf("stage", 32);
  /** How much runs until a scene stands. */
  const workOf = (node: IAutoMovieEnvironmentDeclaration): number => {
    runs = 0;
    assert.ok(view.environment.compile(node).success);
    return runs;
  };
  try {
    assert.ok(db.submit("", [box(), beside]).success);
    const root = db.snapshot("")!.roots.get(rootKey(DECLARATION_KINDS, beside))!;
    const bytes = root.bytes;
    let visits = 0;
    Object.defineProperty(root, "bytes", { get() { ++visits; return bytes; } });
    for (const size of [1, 3]) {
      if (size !== 1) assert.ok(db.submit("", { update: [box(size)] }).success);
      visits = 0;
      const result = view.environment.compile(scene);
      assert.ok(result.success);
      assert.equal(result.value.placements.length, scene.entries.length);
      for (const { bounds } of result.value.placements) {
        assert.ok(bounds);
        assert.equal(bounds.max.x - bounds.min.x, size);
      }
      assert.ok(visits <= 1, `An unrelated source was visited ${visits} times`);
    }
    // The model is there by now. Entries that share it add no work, and each entry that draws its own does.
    assert.equal(workOf(sceneOf("many", 32)), workOf(sceneOf("few", 2)));
    const [, three, four, five] = [2, 3, 4, 5].map((length) => workOf({ ...sceneOf("drawn" + length, length), seed: 123 }));
    assert.ok(four! > three!);
    assert.equal(five! - four!, four! - three!);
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

test("a place borrows its models, so another seed draws none again and an equal place is not laid out again", async (): Promise<void> => {
  const { AutoMovieCompiler } = await import("./index");
  const [entry] = stage().entries;
  const place = (seed: number): IAutoMovieEnvironmentDeclaration =>
    ({ ...stage(), seed, entries: [entry!, { ...entry!, id: "second" }] });
  const count = (capacity: number | undefined, seeds: readonly number[]): readonly number[] => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      ...(capacity !== undefined && { capacity }),
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    try {
      assert.ok(compiler.add(box(3)).success);
      for (const [i, seed] of seeds.entries()) {
        if (i === seeds.length - 1) runs.length = 0;
        assert.ok(compiler.environment.compile(place(seed)).success);
      }
    } finally {
      compiler.close();
    }
    return ["model.assembly", "model.drawing", "environment.layout"].map((name) => runs.filter((run) => run === name).length);
  };
  assert.deepEqual(count(undefined, [1, 2]), [0, 0, 1]);
  assert.deepEqual(count(undefined, [1, 1]), [0, 0, 0]);
  // A full store gives up nothing while one place is compiled, so its second entry finds the model of the first.
  assert.deepEqual(count(1, [1]), [1, 1, 1]);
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
  const location: IAutoMovieCompilerLocation = { file: "box.ts", line: 4, column: 1 };
  const next: ReturnType<typeof box> & { payload: unknown[] } = {
    ...box(2), location, payload: [data, data.buffer, Symbol("value"), (): number => 3],
  };
  const result: ReturnType<typeof compiler.update> = compiler.update(next);
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => [error.kind, error.path, error.sources]), [
    ["unsupported", "$.update[0].payload[0]", [location]],
    ["unsupported", "$.update[0].payload[1]", [location]],
    ["unsupported", "$.update[0].payload[2]", [location]],
    ["function", "$.update[0].payload[3]", [location]],
  ]);
  const retained = compiler.model.product("box", { type: "restExtent" });
  assert.equal(retained.success, false);
  assert.ok(retained.value !== null);
  assert.equal(retained.value.max.x - retained.value.min.x, 1);
  assert.deepEqual(retained.errors.map((error) => [error.kind, error.sources]), [
    ["unsupported", [location]],
    ["unsupported", [location]],
    ["unsupported", [location]],
    ["function", [location]],
  ]);
  // Clean repair with identical accepted bytes clears the retained admission errors.
  assert.ok(compiler.update(box(1)).success);
  assert.equal(width(compiler.model), 1);
  compiler.close();
});

test("retained findings stay private when a caller edits the returned diagnostics", async () => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler({ capacity: 0 });
  using fresh = new AutoMovieCompiler();
  const bad = {
    ...box(2),
    location: { file: "shape.ts", line: 7, column: 3 },
    payload: [Symbol("a"), () => 0],
  };
  const reject = (session: AutoMovieCompiler) => {
    assert.ok(session.add(box()).success);
    const edit = session.update(bad);
    assert.ok(!edit.success);
    assert.deepEqual(edit.errors.map(({ kind }) => kind), ["unsupported", "function"]);
    return edit.errors;
  };
  const errors = reject(compiler);
  reject(fresh);
  const read = (owner: AutoMovieCompiler | IAutoMovieCompilerPin) =>
    owner.model.product("box", { type: "restExtent" });
  const original = read(fresh);
  assert.ok(!original.success && original.value);
  assert.equal(original.value.max.x - original.value.min.x, 1);
  const pin = compiler.pin();
  try {
    Object.assign(errors[0]!.sources[0]!, { line: 22 });
    Object.assign(errors[1]!, { reason: "caller note" });
    const current = read(compiler);
    assert.ok(compiler.update(box(3)).success);
    assert.equal(width(compiler.model), 3);
    assert.deepEqual([current, read(pin)], [original, original]);
  } finally {
    pin.release();
  }
});

test("direct and nested traces decline a digest for answers carrying a rejected edit", async () => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler();
  const read = () => compiler.model.product("box", { type: "restExtent" });
  assert.ok(compiler.add(box()).success);
  const clean = compiler.trace(read);
  assert.ok(clean.value.success && clean.dependency.complete);
  const bad = { ...box(2), extra: Symbol("invalid") };
  assert.ok(!compiler.update(bad).success);
  const outer = compiler.trace(() => compiler.trace(read));
  const rejected = outer.value.value;
  assert.ok(!rejected.success);
  assert.deepEqual(rejected.value, clean.value.value);
  assert.deepEqual(rejected.errors.map(({ kind, path }) => [kind, path]), [
    ["unsupported", "$.update[0].extra"],
  ]);
  const incomplete = { complete: false, digest: null };
  assert.deepEqual([outer.dependency, outer.value.dependency], [incomplete, incomplete]);
  assert.ok(compiler.update(box()).success);
  assert.deepEqual(compiler.trace(read), clean);
});

test("a trace keeps a nested read even when the outer operation catches an exception", async () => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([box(), stage()]).success);
  const read = () => placedWidth(compiler.environment);
  const marker = new Error("end of inspection");
  const caught = () => compiler.trace(() => {
    let observed = 0;
    try {
      compiler.trace(() => {
        observed = read();
        throw marker;
      });
    } catch (error) {
      assert.equal(error, marker);
    }
    return observed;
  });
  for (const size of [1, 3, 1]) {
    assert.ok(compiler.update(box(size)).success);
    const direct = compiler.trace(read);
    assert.equal(direct.value, size);
    assert.ok(direct.dependency.complete);
    assert.deepEqual(caught(), direct);
  }
});

test("a refused close during a model read leaves edits, snapshots and later closure consistent", async () => {
  const { AutoMovieCompiler } = await import("./index");
  let attempted = false;
  using compiler = new AutoMovieCompiler({
    observe({ type }) {
      if (type !== "execute" || attempted) return;
      attempted = true;
      assert.throws(() => compiler.close(), /active transaction/u);
    },
  });
  assert.ok(compiler.add(box()).success);
  assert.equal(width(compiler.model), 1);
  assert.ok(attempted);
  const pin = compiler.pin();
  try {
    assert.ok(compiler.update(box(3)).success);
    assert.equal(width(pin.model), 1);
    assert.equal(width(compiler.model), 3);
    compiler.close();
    assert.ok(!compiler.trace(() => 1).dependency.complete);
    for (const model of [pin.model, compiler.model]) {
      const result = model.product("box", { type: "restExtent" });
      assert.ok(!result.success);
      assert.equal(result.errors[0].kind, "stale");
    }
  } finally {
    pin.release();
  }
});

test.each([0, 1, Infinity])("a mutable replacement cannot switch accepted models under the same name at %s bytes", async (capacity) => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler({ capacity });
  assert.ok(compiler.replace([box(), stage()]).success);
  const live = compiler.open("");
  const read = (view: AutoMovieCompiler | IAutoMovieCompilerPin) =>
    view.model.product("box", { type: "restExtent" });
  const accepted = compiler.trace(() => read(live));
  assert.ok(accepted.value.success && accepted.dependency.complete);
  const before = compiler.pin();
  try {
    const bad = { ...box(2), extra: Symbol("refused") };
    let accesses = 0;
    const incoming = [box(), stage()];
    Object.defineProperty(incoming, 0, { get: () => ++accesses === 1 ? bad : box(7) });
    const failed = live.replace(incoming);
    assert.ok(!failed.success);
    assert.equal(accesses, 1);
    const retained = compiler.trace(() => read(live));
    assert.ok(!retained.value.success);
    assert.deepEqual(retained.value.value, accepted.value.value);
    assert.deepEqual(retained.value.errors.map(({ path }) => path), ["$[0].extra"]);
    assert.deepEqual(retained.dependency, { complete: false, digest: null });
    const rejected = live.pin();
    try {
      assert.ok(compiler.replace([box(4), stage()]).success);
      assert.equal(placedWidth(live.environment), 4);
      assert.deepEqual(read(before), accepted.value);
      assert.deepEqual(compiler.trace(() => read(rejected)), retained);
      assert.ok(live.replace([box(), stage()]).success);
      assert.deepEqual(compiler.trace(() => read(live)), accepted);
      const ending = compiler.trace(() => live.trace(() => {
        const answer = read(live);
        live.close();
        return answer;
      }));
      assert.deepEqual(ending.value.value, accepted.value);
      assert.deepEqual(ending.value.dependency, retained.dependency);
      assert.deepEqual(ending.dependency, retained.dependency);
      assert.deepEqual(compiler.trace(() => read(compiler)), accepted);
    } finally {
      rejected.release();
    }
  } finally {
    before.release();
    live.close();
  }
});

test("a trace of a closed entry marks its enclosing trace incomplete", async () => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler();
  const closed = compiler.open("drawing");
  closed.close();
  const nested = compiler.trace(() => closed.trace(() => 3));
  const incomplete = { complete: false, digest: null };
  assert.equal(nested.value.value, 3);
  assert.deepEqual([nested.value.dependency, nested.dependency], [incomplete, incomplete]);
  assert.ok(compiler.trace(() => 3).dependency.complete);
});

test("a trace distinguishes reads across an edit from reading only the final edition", async () => {
  const { AutoMovieCompiler } = await import("./index");
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.replace([box(), stage()]).success);
  const read = () => placedWidth(compiler.environment);
  const both = compiler.trace(() => {
    const first = read();
    assert.ok(compiler.update(box(4)).success);
    return [first, read()];
  });
  const last = compiler.trace(() => [read(), read()]);
  assert.deepEqual(both.value, [1, 4]);
  assert.deepEqual(last.value, [4, 4]);
  assert.ok(last.dependency.complete);
  assert.notDeepEqual(both.dependency, last.dependency);
});

test("a trace observes admission failures only for the declarations the request reads", async () => {
  const { AutoMovieCompiler } = await import("./index");
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  assert.ok(compiler.replace([box(), other("sibling"), stage()]).success);
  const scene = () => compiler.trace(() => compiler.environment.compile("stage"));
  const sibling = () => compiler.trace(() => compiler.model.product("sibling", { type: "restExtent" }));
  const clean = scene();
  const separate = sibling();
  assert.ok(clean.value.success && clean.dependency.complete && separate.dependency.complete);
  const before = compiler.pin();
  const bad = { ...box(2), extra: Symbol("invalid") };
  assert.ok(!compiler.update(bad).success);
  const refused = compiler.pin();
  try {
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.add(box()).success);
    assert.ok(!fresh.update(bad).success);
    const inline = fresh.environment.compile(stage());
    assert.ok(!inline.success);
    assert.deepEqual(inline.errors.map(({ kind, path }) => [kind, path]), [
      ["unsupported", "$.update[0].extra"],
      ["dependency", "$.update[0].extra"],
    ]);
    assert.deepEqual(inline.errors[1]!.causes, [inline.errors[0]]);
    assert.equal(inline.errors[1]!.severity, inline.errors[0]!.severity);
    runs.length = 0;
    const nested = compiler.trace(scene);
    assert.deepEqual(nested.value.value, inline);
    assert.deepEqual(nested.value.value.value, clean.value.value);
    assert.deepEqual(sibling(), separate);
    const rejectedRuns = runs.splice(0);
    assert.deepEqual(compiler.trace(scene), nested);
    assert.deepEqual(runs, []);
    assert.deepEqual(compiler.trace(() => before.environment.compile("stage")), clean);
    const initialPin = runs.splice(0);
    assert.ok(compiler.update(box()).success);
    assert.deepEqual(scene(), clean);
    const repairedRuns = runs.splice(0);
    const pinned = compiler.trace(() => refused.environment.compile("stage"));
    assert.deepEqual(pinned.value, nested.value.value);
    const refusedPin = runs.splice(0);
    assert.deepEqual(compiler.trace(() => refused.environment.compile("stage")), pinned);
    assert.deepEqual(runs, []);
    const incomplete = { complete: false, digest: null };
    assert.deepEqual([nested.dependency, nested.value.dependency, pinned.dependency],
      [incomplete, incomplete, incomplete]);
    assert.deepEqual({ rejectedRuns, repairedRuns, initialPin, refusedPin }, {
      rejectedRuns: [], repairedRuns: [],
      initialPin: ["model.publication"], refusedPin: ["model.publication"],
    });
  } finally {
    before.release();
    refused.release();
  }
});

test("inline admission refuses symbols before content encoding", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler();
  const location: IAutoMovieCompilerLocation = { file: "box.ts", line: 4, column: 1 };
  const input: ReturnType<typeof box> & { payload: symbol } = { ...box(), location, payload: Symbol() };
  const result: ReturnType<IAutoMovieCompilerModel["product"]> =
    compiler.model.product(input, { type: "restExtent" });
  assert.ok(!result.success);
  assert.equal(result.errors[0].kind, "unsupported");
  assert.deepEqual(result.errors[0].sources, [location]);
  compiler.close();
});

test("share a computed table across entries while isolating writable results and released pins", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  let runs: number = 0;
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "execute") ++runs;
    },
  });
  const pin: IAutoMovieCompilerPin = compiler.pin();
  const other: AutoMovieCompiler = compiler.open("other");
  /** One triangle in the plane z = 0 whose texture grows along x. */
  function triangle(): IAutoMovieCompilerModel.ITangents {
    return {
      positions: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0), normals: Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1),
      uvs: Float32Array.of(0, 0, 1, 0, 0, 1), indices: null,
    };
  }
  const source: IAutoMovieCompilerModel.ITangents = triangle();
  const first: ReturnType<IAutoMovieCompilerModel["tangents"]> = pin.model.tangents(source);
  assert.ok(first.success);
  assert.deepEqual([...first.value.subarray(0, 4)], [1, 0, 0, 1]);
  assert.ok(runs > 0);
  first.value.fill(0);
  source.normals.fill(0);
  const invalid: ReturnType<IAutoMovieCompilerModel["tangents"]> = other.model.tangents(source);
  assert.ok(!invalid.success);
  assert.equal(invalid.errors[0].kind, "range");
  assert.deepEqual(invalid.errors[0].segments, ["normals", 0]);
  pin.release();
  const before: number = runs;
  const stale: ReturnType<IAutoMovieCompilerModel["tangents"]> = pin.model.tangents(triangle());
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  const repeated: ReturnType<IAutoMovieCompilerModel["tangents"]> = other.model.tangents(triangle());
  assert.ok(repeated.success);
  assert.deepEqual([...repeated.value.subarray(0, 4)], [1, 0, 0, 1]);
  assert.equal(runs, before);
  compiler.close();
});

test("request environment, staging and film independently through the public root", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const compiler: AutoMovieCompiler = new sdk.AutoMovieCompiler();
  assert.ok(compiler.environment.compile({
    type: "environment", id: "empty", entries: [],
  }).success);
  assert.ok(!compiler.environment.compile("empty").success);
  assert.ok(compiler.staging.compile({ staging: stillBall("local") }).success);
  assert.ok(!compiler.staging.compile({ staging: "local" }).success);
  const clock: IAutoMovieFilmFrameClock = compiler.film.clock;
  const rate: ReturnType<typeof clock.rate> = clock.rate([48000, 2002]);
  assert.ok(rate.success);
  assert.equal(clock.ticksPerFrame([1, 24000], rate.value).value, 1001);
  assert.equal(clock.frame(3003, 1001).value, 3);
  assert.ok(!clock.frame(3004, 1001).success);
  compiler.close();
});

test("the observer sees a compile of a staging and its end only when what it says has changed", async (): Promise<void> => {
  const sdk = await import("./index");
  const events: { closed: boolean }[] = [];
  const compiler = new sdk.AutoMovieCompiler({
    observe(event, onComplete) {
      if (event.type !== "execute") return;
      const record = { closed: false };
      events.push(record);
      onComplete?.(() => { record.closed = true; });
    },
  });
  /** Whether something ran since the last question. Everything that began has ended. */
  function ran(): boolean {
    assert.ok(events.every((event) => event.closed));
    return events.splice(0).length > 0;
  }
  function moved(angle: number, end: number = 10): IAutoMovieStaging {
    return createBarrierStaging({ angle, end });
  }
  try {
    assert.ok(compiler.add(moved(80)).success);
    const first = compiler.staging.compile({ staging: "barrier" });
    assert.ok(first.success);
    assert.equal(first.value.motion.interval.end, 10);
    assert.ok(ran());
    assert.ok(compiler.add(other("unrelated")).success);
    assert.ok(compiler.staging.compile({ staging: "barrier" }).success);
    assert.equal(ran(), false);
    // A hinge that ends at 90 degrees cannot stand at 120, and what is told once is kept.
    assert.ok(compiler.update(moved(120)).success);
    const missed = compiler.staging.compile({ staging: "barrier" });
    assert.ok(!missed.success && missed.errors.length > 0);
    assert.ok(ran());
    assert.deepEqual(compiler.staging.compile({ staging: "barrier" }), missed);
    assert.equal(ran(), false);
    assert.ok(compiler.update(moved(80, 5)).success);
    const updated = compiler.staging.compile({ staging: "barrier" });
    assert.ok(updated.success);
    assert.equal(updated.value.motion.interval.end, 5);
    assert.equal(first.value.motion.interval.end, 10);
    assert.ok(ran());
  } finally {
    compiler.close();
  }
});

test("a family is installed by its first use and once for all entries", async (): Promise<void> => {
  const { createSession } = await import("./internal/session");
  const { productionServices } = await import("./internal/session/productionServices");
  const { services, installed } = countInstalls(productionServices);
  const session: ISession = createSession({}, services);
  const view: IView = session.open("scene");
  assert.equal(session.database.store.queries.size, 0);
  session.database.submit("scene", [box(), stillBall("p")]);
  assert.deepEqual(installed, [] as readonly string[]);
  assert.equal(width(view.model), 1);
  assert.deepEqual(installed, ["model"]);
  assert.ok(view.staging.compile({ staging: "p" }).success);
  assert.ok(installed.includes("staging") && !installed.includes("film"));
  assert.ok(view.film.clock.rate(24).success);
  assert.ok(session.open("another").film.clock.rate(30).success);
  assert.ok(installed.includes("film"));
  assert.equal(new Set(installed).size, installed.length);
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
    const cold: number = executions.length;
    assert.ok(cold > 0);
    assert.equal(width(model), 2);
    assert.equal(executions.length, cold);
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

test("a refused staging is located at each place where it is written, and by its name without one", async (): Promise<void> => {
  const { AutoMovieCompilerStaging } = await import("./index");
  const compiler = new AutoMovieCompilerStaging();
  try {
    const staging: IAutoMovieStaging = { ...stillBall("still"), end: { type: "instant", id: "never" } };
    const places: readonly (readonly IAutoMovieCompilerLocation[])[] = [7, 21, 7, null].map(
      (line) => line === null ? [] : [{ file: "yard.ts", line, column: 1 }],
    );
    for (const [location] of places) {
      const result = compiler.compile({ staging: { ...staging, ...(location && { location }) } });
      assert.ok(!result.success);
      const [error] = result.errors;
      assert.ok(error?.domain === "compiler");
      assert.deepEqual(error.sources, location ? [location] : []);
    }
  } finally {
    compiler.close();
  }
});

test("a compiled motion and a film reader outlive their own compiler sessions", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const staging = new sdk.AutoMovieCompilerStaging();
  const film = new sdk.AutoMovieCompilerFilm();
  try {
    assert.equal(staging.replace([stillBall("still")]).value, true);
    const compiled = staging.compile({ staging: "still" });
    assert.ok(compiled.success);
    staging.close();
    const stale = staging.compile({ staging: "still" });
    assert.ok(!stale.success);
    assert.equal(stale.errors[0]?.kind, "stale");
    assert.deepEqual(compiled.value.motion.interval, { start: 0, end: 2 });
    assert.equal(film.edit({ add: [stillFilm(100, 0)] }).value, true);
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
    staging.close();
    film.close();
  }
});

test("root family instances share one lazy registry and borrow their entry lifetime", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const root = new sdk.AutoMovieCompiler();
  try {
    const { model, environment, staging, film } = root;
    assert.ok(model instanceof sdk.AutoMovieCompilerModel);
    assert.ok(environment instanceof sdk.AutoMovieCompilerEnvironment);
    assert.ok(staging instanceof sdk.AutoMovieCompilerStaging);
    assert.ok(film instanceof sdk.AutoMovieCompilerFilm);
    assert.equal(root.model, model);
    assert.equal(root.environment, environment);
    assert.equal(root.staging, staging);
    assert.equal(root.film, film);
    const second = root.open("second");
    assert.notEqual(second.model, model);
    assert.equal(root.replace([box(2), stage(), stillBall("wait"), stillFilm(100, 0)]).value, true);
    const queries = root["session"].database.store.queries;
    assert.equal(queries.size, 0);
    assert.equal(width(model), 2);
    const modelOnly: number = queries.size;
    assert.ok(modelOnly > 0);
    assert.equal(placedWidth(environment), 2);
    assert.ok(queries.size > modelOnly);
    assert.equal(model.update(box(4)).value, true);
    model.close();
    assert.equal(placedWidth(environment), 4);
    assert.ok(!second.model.compile("box").success);
    assert.ok(staging.compile({ staging: "wait" }).success);
    const withoutFilm: number = queries.size;
    assert.ok(film.prepare("film").success);
    assert.ok(queries.size > withoutFilm);
    root.close();
    assert.equal(queries.size, 0);
    const stale = environment.compile("stage");
    assert.ok(!stale.success);
    assert.equal(stale.errors[0].kind, "stale");
    assert.ok(!second.add(box()).success);
  } finally {
    root.close();
  }
});

test("standalone AutoMovieCompilerMotion evaluates continuity independently and enforces session closure", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const motion = new sdk.AutoMovieCompilerMotion();
  try {
    const stillRotation = { x: 0, y: 0, z: 0, w: 1 };
    const unitScale = { x: 1, y: 1, z: 1 };
    const pass = motion.audit.inspection.continuity({
      kind: "step",
      path: "shot.step",
      boundary: "continuous",
      before: { seconds: 0, transform: { translation: { x: 0, y: 0, z: 0 }, rotation: stillRotation, scale: unitScale } },
      after: { seconds: 1, transform: { translation: { x: 0.5, y: 0, z: 0 }, rotation: stillRotation, scale: unitScale } },
      maxDistance: 1.0,
    });
    assert.ok(pass.success);
    assert.equal(pass.value.type, "checked");
    if (pass.value.type === "checked") {
      assert.equal(pass.value.violations.length, 0);
      assert.equal(pass.value.motion?.distance, 0.5);
    }

    const over = motion.audit.inspection.continuity({
      kind: "step",
      path: "shot.step",
      boundary: "continuous",
      before: { seconds: 0, transform: { translation: { x: 0, y: 0, z: 0 }, rotation: stillRotation, scale: unitScale } },
      after: { seconds: 1, transform: { translation: { x: 2.0, y: 0, z: 0 }, rotation: stillRotation, scale: unitScale } },
      maxDistance: 1.0,
    });
    assert.ok(over.success && over.value.type === "checked");
    assert.equal(over.value.violations.length, 1);
    assert.equal(over.value.motion?.distance, 2.0);

    const unsupported = motion.audit.inspection.continuity({
      kind: "step",
      path: "shot.step",
      boundary: "unavailable",
    });
    assert.equal(unsupported.success, false);
    assert.equal(unsupported.value.type, "unsupported");
    assert.ok(unsupported.errors.length > 0);

    assert.equal(motion.add(box(2)).value, true);
    motion.close();
    const stale = motion.add(box(3));
    assert.equal(stale.success, false);
    assert.equal(stale.errors[0]?.kind, "stale");
  } finally {
    motion.close();
  }
});

test("a staging in an environment follows an edit of a model that stands there, and one elsewhere does not", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const executed: string[] = [];
  const compiler = new sdk.AutoMovieCompiler({
    observe(event) {
      if (event.type === "execute") executed.push(event.name);
    },
  });
  const crate = (width: number): IAutoMovieModelDeclaration => ({
    ...box(width), physics: { material: "wood" }, parts: [{ id: "shape", mass: 2, shape: { type: "box", width, height: 1, depth: 1 } }],
  });
  const inside: IAutoMovieStaging = {
    ...stillBall("inside"),
    bodies: [
      {
        id: "yard", rig: { type: "reference", target: "environment", id: "stage" }, fixed: true,
        start: { in: { type: "world" }, place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      },
      ...stillBall("inside").bodies,
    ],
  };
  try {
    assert.ok(compiler.replace([crate(2), stage(), inside, stillBall("elsewhere")]).success);
    const compile = (staging: string): void => assert.ok(compiler.staging.compile({ staging }).success, staging);
    for (const staging of ["inside", "elsewhere"]) compile(staging);
    executed.splice(0);
    assert.ok(compiler.update(crate(6)).success);
    compile("elsewhere");
    assert.deepEqual(executed.splice(0), []);
    compile("inside");
    for (const part of ["environment.layout", "rigReading.rig", "stagingCompilation.played"])
      assert.equal(executed.filter((one) => one === part).length, 1, part);
    assert.equal(placedWidth(compiler.environment), 6);
  } finally {
    compiler.close();
  }
});

test("incremental environment repaint, move, held reader, undo and multi-entry isolation match fresh session (#8793)", async (): Promise<void> => {
  const sdk: typeof import("./index") = await import("./index");
  const makePlaza = (
    count: number,
    overrides?: Readonly<Record<number, { readonly x?: number; readonly color?: string; readonly height?: number }>>,
    extra: readonly IAutoMovieEnvironmentDeclaration["entries"][number][] = [],
  ): IAutoMovieEnvironmentDeclaration => ({
    type: "environment",
    id: "plaza",
    entries: [
      ...Array.from({ length: count }, (_, i) => {
        const ov = overrides?.[i];
        return {
          type: "place" as const,
          id: `block-${i}`,
          place: { offset: { x: ov?.x ?? i * 3, y: 0, z: 0 } },
          content: {
            type: "mass" as const,
            height: ov?.height ?? 2,
            finish: { color: ov?.color ?? "#224488" },
            outline: { type: "rectangle" as const, x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        };
      }),
      ...extra,
    ],
  });

  // Verify real public `environment.elements` session behavior at both 20 and 40 elements.
  for (const n of [20, 40] as const) {
    const executed: string[] = [];
    const compiler = new sdk.AutoMovieCompiler({
      observe(event) {
        if (event.type === "execute") executed.push(event.name);
      },
    });
    const checkFresh = (decl: IAutoMovieEnvironmentDeclaration): void => {
      const fresh = new sdk.AutoMovieCompiler({ capacity: 0 });
      try {
        assert.ok(fresh.replace([decl]).success);
        const actualCompile = compiler.environment.compile("plaza");
        const freshCompile = fresh.environment.compile("plaza");
        assert.deepEqual(actualCompile, freshCompile);
        assert.ok(actualCompile.value !== null && freshCompile.value !== null);
        assert.deepEqual(
          compiler.environment.display(actualCompile.value),
          fresh.environment.display(freshCompile.value),
        );
      } finally {
        fresh.close();
      }
    };
    try {
      const base = makePlaza(n);
      assert.ok(compiler.replace([base]).success);

      // Cold compile + pin + held reader before edits.
      const cold = compiler.environment.compile("plaza");
      assert.ok(cold.success);
      assert.equal(cold.value.placements.length, n);
      const oldPin = compiler.pin();
      const oldReader = compiler.environment.prepare({ environment: "plaza", anchors: [["block-0"]], spaces: [] });
      assert.ok(oldReader.success);
      const coldDraw = compiler.environment.display(cold.value);
      assert.ok(coldDraw.success);
      const coldR = coldDraw.value[0]!.model.materials[0]!.baseColor.r;
      assert.ok(coldR < 0.2, `expected blue base color, got r=${coldR}`);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 1);
      assert.equal(executed.filter((name) => name === "environment.layout").length, 1);
      executed.splice(0);

      // Warm compile performs zero executions.
      const warm = compiler.environment.compile("plaza");
      assert.ok(warm.success);
      assert.deepEqual(executed.splice(0), []);

      // Repaint block-0 -> must NOT be swallowed by `environment.elements` equals; display reflects new red color.
      const repaintedDecl = makePlaza(n, { 0: { color: "#cc4422" } });
      assert.ok(compiler.update(repaintedDecl).success);
      const repainted = compiler.environment.compile("plaza");
      assert.ok(repainted.success);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 1);
      assert.equal(executed.filter((name) => name === "environment.layout").length, 1);
      const repaintDraw = compiler.environment.display(repainted.value);
      assert.ok(repaintDraw.success);
      assert.ok(repaintDraw.value[0]!.model.materials[0]!.baseColor.r > 0.5, "repainted drawing must reflect new red color");
      // Held pin, held compiled snapshot, and held reader all preserve pre-edit state cleanly.
      const pinDraw = oldPin.environment.display(cold.value);
      assert.ok(pinDraw.success);
      assert.equal(pinDraw.value[0]!.model.materials[0]!.baseColor.r, coldR);
      assert.equal(oldReader.value.anchors[0]?.frame.position.x, 0);
      checkFresh(repaintedDecl);
      executed.splice(0);

      // Move repainted block-0 -> retains new red finish AND updates position to x = -4.
      const movedDecl = makePlaza(n, { 0: { color: "#cc4422", x: -4 } });
      assert.ok(compiler.update(movedDecl).success);
      const moved = compiler.environment.compile("plaza");
      assert.ok(moved.success);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 1);
      assert.equal(moved.value.placements[0]!.frame.position.x, -4);
      const movedDraw = compiler.environment.display(moved.value);
      assert.ok(movedDraw.success);
      assert.ok(movedDraw.value[0]!.model.materials[0]!.baseColor.r > 0.5);
      assert.equal(oldReader.value.anchors[0]?.frame.position.x, 0);
      checkFresh(movedDecl);
      executed.splice(0);

      // One-step undo back to repaintedDecl hits real Compiler cache with zero element executions.
      assert.ok(compiler.update(repaintedDecl).success);
      const undone = compiler.environment.compile("plaza");
      assert.ok(undone.success);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 0);
      assert.equal(undone.value.placements[0]!.frame.position.x, 0);
      checkFresh(repaintedDecl);
      executed.splice(0);

      // Actual localized geometry edit on block-0 (`height: 2 -> 3.5`) runs once, matches fresh at N=20 and N=40,
      // and repeating the query performs zero extra element runs.
      const resizedDecl = makePlaza(n, { 0: { color: "#cc4422", height: 3.5 } });
      assert.ok(compiler.update(resizedDecl).success);
      const resized = compiler.environment.compile("plaza");
      assert.ok(resized.success);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 1);
      assert.equal(resized.value.placements[0]!.bounds!.max.y, 3.5);
      checkFresh(resizedDecl);
      executed.splice(0);
      const resizedWarm = compiler.environment.compile("plaza");
      assert.ok(resizedWarm.success);
      assert.equal(executed.filter((name) => name === "environment.elements").length, 0);

      // Second independent entry with the same environment id `"plaza"` stays isolated.
      const second = compiler.open("second");
      const secondDecl = makePlaza(n, { 0: { color: "#22aa44", x: 12 } });
      assert.ok(second.replace([secondDecl]).success);
      const secondCompiled = second.environment.compile("plaza");
      assert.ok(secondCompiled.success);
      assert.equal(secondCompiled.value.placements[0]!.frame.position.x, 12);
      assert.equal(compiler.environment.compile("plaza").value?.placements[0]!.frame.position.x, 0);

      // Ordered findings parity with a faulty entry.
      const faultyDecl = makePlaza(
        n,
        { 0: { color: "#cc4422" } },
        [{
          type: "place",
          id: "orphan",
          place: { on: ["missing-anchor"], offset: { x: 1, y: 0, z: 0 } },
          content: {
            type: "mass",
            height: 1,
            finish: { color: "#446688" },
            outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
          },
        }],
      );
      assert.ok(compiler.update(faultyDecl).success);
      const faultyRes = compiler.environment.compile("plaza");
      assert.equal(faultyRes.success, false);
      assert.ok(faultyRes.errors.length > 0);
      checkFresh(faultyDecl);
      oldPin.release();
    } finally {
      compiler.close();
    }
  }
});

test("registers non-built-in environment content kinds via AutoMovieCompiler.IProps with no stale reuse across changed registrations (#8827)", async (): Promise<void> => {
  const sdk = await import("./index");
  type KindMap = NonNullable<AutoMovieCompiler.IProps["environmentKinds"]>;
  type KindEntry = KindMap extends ReadonlyMap<string, infer V> ? V : never;

  const makeArchwayKind = (extraHeight: number): KindEntry => ({
    finishes: (body) => {
      const data = body as { readonly finish?: { readonly color: string; readonly roughness?: number } };
      return data.finish ? [{ finish: data.finish, path: ["finish"] }] : [];
    },
    lay: (builder, id, body, { frame }) => {
      const data = body as { readonly spanHeight: number };
      builder.publish([id, "crown"], {
        position: {
          x: frame.position.x,
          y: frame.position.y + data.spanHeight + extraHeight,
          z: frame.position.z,
        },
        rotation: frame.rotation,
      });
      return () => {};
    },
  });

  const side = (id: string, base: number) => ({
    type: "place",
    id,
    content: {
      type: "enclosed",
      extrude: {
        base, height: 2,
        outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
      },
    },
  } as const);
  const envDecl: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "arch-scene",
    entries: [
      side("below", 0),
      side("above", 2.4),
      {
        type: "place",
        id: "arch",
        place: { offset: { x: 2, y: 0, z: 0 } },
        content: {
          type: "archway",
          spanHeight: 3,
          finish: { color: "#888888", roughness: 0.5 },
        },
      },
      {
        type: "place",
        id: "deck-slab",
        place: { offset: { x: 0, y: 2, z: 0 } },
        content: {
          type: "mass",
          height: 0.4,
          finish: { color: "#666666", roughness: 0.6 },
          outline: { type: "rectangle", x: -3, z: -3, width: 6, depth: 6 },
        },
      },
    ],
    openings: [
      {
        id: "hatch",
        kind: "hatch",
        hostId: "deck-slab",
        from: ["below"],
        to: ["above"],
        fill: { type: "void", width: 1.0, height: 1.0 },
      },
    ],
  };

  const shared = sdk.AutoMovieCompiler.createSharedStore();
  // Attach an incidental extra `version` field to both distinct handlers: `IEnvironmentKind`
  // has no version contract, so shared-store partitioning must key by handler identity rather
  // than colliding on undeclared metadata.
  const kindV1 = Object.assign(makeArchwayKind(0), { version: "same-incidental-v1" });
  const kindV2 = Object.assign(makeArchwayKind(2), { version: "same-incidental-v1" });
  const mutableKinds = new Map<string, KindEntry>([["archway", kindV1]]);

  const executed1: string[] = [];
  const compiler1 = new sdk.AutoMovieCompiler({
    shared,
    environmentKinds: mutableKinds,
    observe: ({ type, name }) => {
      if (type === "execute") executed1.push(name);
    },
  });
  try {
    assert.ok(compiler1.replace([envDecl]).success);
    const compiled1 = compiler1.environment.compile("arch-scene");
    assert.ok(compiled1.success, JSON.stringify(compiled1.success ? null : compiled1.errors));
    const anchor1 = compiler1.environment.anchor({ environment: "arch-scene", path: ["arch", "crown"] });
    assert.ok(anchor1.success, JSON.stringify(anchor1.success ? null : anchor1.errors));
    assert.deepEqual(anchor1.value.frame.position, { x: 2, y: 3, z: 0 });
    assert.equal(executed1.filter((n) => n === "environment.layout").length, 1);

    // #8828 ID-only host opening resolves against compiled `deck-slab` host through the installed layout.
    const hatchAnchor = compiler1.environment.anchor({ environment: "arch-scene", path: ["openings", "hatch"] });
    assert.ok(hatchAnchor.success, JSON.stringify(hatchAnchor.success ? null : hatchAnchor.errors));
    assert.ok(Math.abs(hatchAnchor.value.frame.position.y - 2.2) < 1e-6, JSON.stringify(hatchAnchor.value.frame));
    const graph1 = compiler1.environment.routeGraph("arch-scene");
    assert.ok(graph1.success, JSON.stringify(graph1.success ? null : graph1.errors));
    const hatchPortal = graph1.value.portals.find((p) => p.id === "arch-scene/openings/hatch");
    assert.ok(hatchPortal !== undefined, JSON.stringify(graph1.value.portals));
    assert.equal(hatchPortal.width, 1.0);
    assert.equal(hatchPortal.height, 1.0);
    assert.equal(hatchPortal.spaceId, "arch-scene/below");
    assert.ok(graph1.value.portals.some((p) =>
      p.id === "arch-scene/openings/hatch/to" && p.spaceId === "arch-scene/above"));

    const missingRooms = compiler1.environment.compile({
      ...envDecl,
      id: "arch-missing-rooms",
      entries: envDecl.entries.filter((entry) => entry.id !== "below" && entry.id !== "above"),
    });
    assert.ok(!missingRooms.success);
    assert.deepEqual(missingRooms.errors.map((error) => error.segments), [
      ["openings", 0, "from"], ["openings", 0, "to"],
    ]);

    // Negative control: ID-only opening referencing a missing host reports an actionable fault.
    const missingHostRes = compiler1.environment.compile({
      ...envDecl,
      id: "arch-missing-host",
      openings: [
        {
          id: "bad-hatch",
          kind: "hatch",
          hostId: "missing-slab",
          from: ["below"],
          to: ["above"],
          fill: { type: "void", width: 1.0, height: 1.0 },
        },
      ],
    });
    assert.equal(missingHostRes.success, false);
    assert.ok(
      missingHostRes.errors.some((e) => e.reason.includes("missing-slab")),
      JSON.stringify(missingHostRes.errors),
    );

    // Warm repeat performs zero executions.
    executed1.splice(0);
    const warm1 = compiler1.environment.compile("arch-scene");
    assert.ok(warm1.success);
    assert.equal(executed1.filter((n) => n === "environment.layout").length, 0);

    // Mutating caller's Map after session open never corrupts compiler1's snapshotted registry.
    mutableKinds.set("archway", kindV2);
    const afterMutate = compiler1.environment.anchor({ environment: "arch-scene", path: ["arch", "crown"] });
    assert.ok(afterMutate.success);
    assert.equal(afterMutate.value.frame.position.y, 3);
  } finally {
    compiler1.close();
  }

  // Changed registration under the IDENTICAL kind key `"archway"` and IDENTICAL declaration
  // sharing the SAME `shared` store MUST NOT reuse stale `kindV1` layout results!
  const executed2: string[] = [];
  const compiler2 = new sdk.AutoMovieCompiler({
    shared,
    environmentKinds: new Map<string, KindEntry>([["archway", kindV2]]),
    observe: ({ type, name }) => {
      if (type === "execute") executed2.push(name);
    },
  });
  try {
    assert.ok(compiler2.replace([envDecl]).success);
    const compiled2 = compiler2.environment.compile("arch-scene");
    assert.ok(compiled2.success, JSON.stringify(compiled2.success ? null : compiled2.errors));
    const anchor2 = compiler2.environment.anchor({ environment: "arch-scene", path: ["arch", "crown"] });
    assert.ok(anchor2.success, JSON.stringify(anchor2.success ? null : anchor2.errors));
    assert.deepEqual(anchor2.value.frame.position, { x: 2, y: 5, z: 0 });
    assert.equal(executed2.filter((n) => n === "environment.layout").length, 1);
  } finally {
    compiler2.close();
  }

  // Negative control: session without `"archway"` registered refuses unknown kind even with `shared`.
  const compiler3 = new sdk.AutoMovieCompiler({ shared });
  try {
    assert.ok(compiler3.replace([envDecl]).success);
    const compiled3 = compiler3.environment.compile("arch-scene");
    assert.equal(compiled3.success, false);
    assert.ok(
      compiled3.errors.some((e) => e.reason.includes("archway")),
      JSON.stringify(compiled3.errors),
    );
  } finally {
    compiler3.close();
    shared.close();
  }

  // O(1) lookup scaling check (#8827): doubling registered external kinds from N=8 to 2N=16
  // invokes `archway.lay` exactly once cold (0 warm) and invokes zero unused-kind handlers.
  for (const kindCount of [8, 16] as const) {
    let archwayLayCalls = 0;
    let unusedKindCalls = 0;
    const registry = new Map<string, KindEntry>();
    for (let i = 0; i < kindCount - 1; ++i) {
      registry.set(`unused-kind-${i}`, {
        finishes: () => {
          ++unusedKindCalls;
          return [];
        },
        lay: () => {
          ++unusedKindCalls;
          return () => {};
        },
      });
    }
    const baseArchway = makeArchwayKind(0);
    registry.set("archway", {
      ...baseArchway,
      lay: (builder, id, body, context) => {
        ++archwayLayCalls;
        return baseArchway.lay!(builder, id, body, context);
      },
    });
    const scaled = new sdk.AutoMovieCompiler({ environmentKinds: registry });
    try {
      assert.ok(scaled.replace([envDecl]).success);
      const cold = scaled.environment.compile("arch-scene");
      assert.ok(cold.success);
      assert.equal(archwayLayCalls, 1);
      assert.equal(unusedKindCalls, 0);
      const warm = scaled.environment.compile("arch-scene");
      assert.ok(warm.success);
      assert.equal(archwayLayCalls, 1);
      assert.equal(unusedKindCalls, 0);
    } finally {
      scaled.close();
    }
  }
});

test("trace captures cross-process deterministic tracked dependencies across edits without re-evaluating unaffected queries (#8001)", async () => {
  const sdk = await import("./index");
  const makeEnv = (id: string, color: string, height: number): IAutoMovieEnvironmentDeclaration => ({
    type: "environment",
    id,
    entries: [
      {
        type: "place",
        id: "block",
        place: { offset: { x: 0, y: 0, z: 0 } },
        content: {
          type: "mass",
          height,
          finish: { color, roughness: 0.5 },
          outline: { type: "rectangle", x: -1, z: -1, width: 2, depth: 2 },
        },
      },
    ],
  });

  const envA = makeEnv("env-a", "#335577", 1.2);
  const envB = makeEnv("env-b", "#775533", 2.0);
  const envBEdited = makeEnv("env-b", "#992211", 2.4);

  const executed: string[] = [];
  const compiler = new sdk.AutoMovieCompiler({
    observe: ({ type, name }) => {
      if (type === "execute") executed.push(name);
    },
  });
  let coldDigestA: string;
  let coldDigestB: string;
  try {
    assert.ok(compiler.replace([envA, envB]).success);

    const tracedA1 = compiler.trace(() => compiler.environment.compile("env-a"));
    assert.ok(tracedA1.value.success);
    assert.equal(tracedA1.dependency.complete, true);
    assert.ok(
      typeof tracedA1.dependency.digest === "string" &&
        /^sha256:[0-9a-f]{64}$/u.test(tracedA1.dependency.digest),
      JSON.stringify(tracedA1.dependency),
    );
    coldDigestA = tracedA1.dependency.digest;

    const tracedB1 = compiler.trace(() => compiler.environment.compile("env-b"));
    assert.ok(tracedB1.value.success);
    assert.equal(tracedB1.dependency.complete, true);
    assert.ok(tracedB1.dependency.digest !== null);
    assert.notEqual(tracedB1.dependency.digest, coldDigestA);
    coldDigestB = tracedB1.dependency.digest;

    // Nested trace propagates inner reads into outer trace.
    const nested = compiler.trace(() => {
      const innerA = compiler.trace(() => compiler.environment.compile("env-a"));
      const innerB = compiler.trace(() => compiler.environment.compile("env-b"));
      return { innerA, innerB };
    });
    assert.equal(nested.dependency.complete, true);
    assert.equal(nested.value.innerA.dependency.digest, coldDigestA);
    assert.equal(nested.value.innerB.dependency.digest, coldDigestB);
    assert.notEqual(nested.dependency.digest, coldDigestA);
    assert.notEqual(nested.dependency.digest, coldDigestB);

    // Edit ONLY env-b: env-a's tracked dependency stays identical with ZERO layout re-executions,
    // while env-b's tracked dependency changes and re-executes once.
    executed.splice(0);
    assert.ok(compiler.update(envBEdited).success);

    const tracedA2 = compiler.trace(() => compiler.environment.compile("env-a"));
    assert.ok(tracedA2.value.success);
    assert.equal(tracedA2.dependency.complete, true);
    assert.equal(tracedA2.dependency.digest, coldDigestA);
    assert.equal(executed.filter((n) => n === "environment.layout").length, 0);

    const tracedB2 = compiler.trace(() => compiler.environment.compile("env-b"));
    assert.ok(tracedB2.value.success);
    assert.equal(tracedB2.dependency.complete, true);
    assert.notEqual(tracedB2.dependency.digest, coldDigestB);
    assert.equal(executed.filter((n) => n === "environment.layout").length, 1);

    // Editing a shared/affected declaration (env-a itself) changes env-a's dependency.
    assert.ok(compiler.update(makeEnv("env-a", "#335577", 1.8)).success);
    const tracedA3 = compiler.trace(() => compiler.environment.compile("env-a"));
    assert.ok(tracedA3.value.success);
    assert.equal(tracedA3.dependency.complete, true);
    assert.notEqual(tracedA3.dependency.digest, coldDigestA);
  } finally {
    compiler.close();
  }

  // The identity belongs to the observed environment, even when the request
  // releases its last record before the outer trace closes.
  for (const capacity of [0, 1, 2 ** 22]) {
    using session = new sdk.AutoMovieCompiler({ capacity });
    const compile = () => session.environment.compile("env-b");
    assert.ok(session.replace([envA, envB]).success);
    const first = session.trace(compile);
    assert.ok(first.value.success);
    assert.equal(first.dependency.digest, coldDigestB);
    const mixed = session.trace(() => {
      assert.deepEqual(compile(), first.value);
      assert.ok(session.update(envBEdited).success);
      return compile();
    });
    const last = session.trace(compile);
    assert.ok(last.value.success);
    assert.deepEqual(mixed.value, last.value);
    assert.ok(mixed.dependency.complete && last.dependency.complete);
    assert.notEqual(last.dependency.digest, coldDigestB);
    assert.notEqual(mixed.dependency.digest, last.dependency.digest);
    assert.ok(session.update(envB).success);
    assert.deepEqual(session.trace(compile), first);
  }

  // Closed session fails closed (`complete: false, digest: null`).
  const closedTrace = compiler.trace(() => compiler.environment.compile("env-a"));
  assert.equal(closedTrace.value.success, false);
  assert.equal(closedTrace.dependency.complete, false);
  assert.equal(closedTrace.dependency.digest, null);

  // Fresh independent session (simulating a new CLI process) reproduces the EXACT same digest for env-a!
  const fresh = new sdk.AutoMovieCompiler();
  try {
    assert.ok(fresh.replace([envA, envBEdited]).success);
    const tracedFreshA = fresh.trace(() => fresh.environment.compile("env-a"));
    assert.ok(tracedFreshA.value.success);
    assert.equal(tracedFreshA.dependency.complete, true);
    assert.equal(tracedFreshA.dependency.digest, coldDigestA);
  } finally {
    fresh.close();
  }

  // Changed bundle compilerDigest invalidates tracked dependency identity.
  const bundled1 = new sdk.AutoMovieCompiler({
    identity: () => ({
      compilerDigest: "bundle-v1",
      productionDigest: "source",
      runtime: "node",
      platform: "win32",
      architecture: "x64",
    }),
  });
  const bundled2 = new sdk.AutoMovieCompiler({
    identity: () => ({
      compilerDigest: "bundle-v2",
      productionDigest: "source",
      runtime: "node",
      platform: "win32",
      architecture: "x64",
    }),
  });
  try {
    assert.ok(bundled1.replace([envA]).success);
    assert.ok(bundled2.replace([envA]).success);
    const d1 = bundled1.trace(() => bundled1.environment.compile("env-a")).dependency;
    const d2 = bundled2.trace(() => bundled2.environment.compile("env-a")).dependency;
    assert.equal(d1.complete, true);
    assert.equal(d2.complete, true);
    assert.notEqual(d1.digest, d2.digest);
    assert.notEqual(d1.digest, coldDigestA);
  } finally {
    bundled1.close();
    bundled2.close();
  }

  // Unversioned custom environmentKinds fail closed (`complete: false, digest: null`).
  type KindEntry = NonNullable<AutoMovieCompiler.IProps["environmentKinds"]> extends ReadonlyMap<
    string,
    infer Value
  >
    ? Value
    : never;
  const customKind: KindEntry = {
    lay: () => () => {},
  };
  const withCustomKind = new sdk.AutoMovieCompiler({
    environmentKinds: new Map<string, KindEntry>([["custom-unversioned", customKind]]),
  });
  try {
    assert.ok(withCustomKind.replace([envA]).success);
    const customTrace = withCustomKind.trace(() => withCustomKind.environment.compile("env-a"));
    assert.ok(customTrace.value.success);
    assert.equal(customTrace.dependency.complete, false);
    assert.equal(customTrace.dependency.digest, null);
  } finally {
    withCustomKind.close();
  }

  // Ordered versioned generators preserve order sensitivity on overlapping kinds while reusing equal order across sessions.
  const makeVersionedGen = (version: string) => ({
    version,
    products: { overlap: ["restExtent"] } as NonNullable<AutoMovieCompiler.IProps["generators"]>[number]["products"],
    install: () => () => ({
      product: (() => ({ success: true, value: null })) as never,
    }),
  });
  const genA = makeVersionedGen("gen-a@v1");
  const genB = makeVersionedGen("gen-b@v2");
  const ord1 = new sdk.AutoMovieCompiler({ generators: [genA, genB] });
  const ord2 = new sdk.AutoMovieCompiler({ generators: [makeVersionedGen("gen-a@v1"), makeVersionedGen("gen-b@v2")] });
  const swapped = new sdk.AutoMovieCompiler({ generators: [genB, genA] });
  try {
    assert.ok(ord1.replace([envA]).success);
    assert.ok(ord2.replace([envA]).success);
    assert.ok(swapped.replace([envA]).success);
    const dOrd1 = ord1.trace(() => ord1.environment.compile("env-a")).dependency;
    const dOrd2 = ord2.trace(() => ord2.environment.compile("env-a")).dependency;
    const dSwap = swapped.trace(() => swapped.environment.compile("env-a")).dependency;
    assert.equal(dOrd1.complete, true);
    assert.equal(dOrd2.complete, true);
    assert.equal(dSwap.complete, true);
    assert.equal(dOrd1.digest, dOrd2.digest);
    assert.notEqual(dOrd1.digest, dSwap.digest);
  } finally {
    ord1.close();
    ord2.close();
    swapped.close();
  }
});
