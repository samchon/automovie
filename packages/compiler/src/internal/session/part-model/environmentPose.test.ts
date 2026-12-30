import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { SALOON, saloonModel, saloonRooms } from "../../test/saloonRooms";

const DOOR = ["r0", ...SALOON] as const;
const marker = (id: string, x: number) => ({
  type: "place", id, place: { offset: { x, y: 0.9, z: 2 } },
  content: { type: "mass", height: 0.2, finish: { color: "#aaaaaa" },
    outline: { type: "rectangle", x: -0.1, z: -0.1, width: 0.2, depth: 0.2 } },
} as const);
const YARD: IAutoMovieEnvironmentDeclaration = {
  type: "environment", id: "yard", space: saloonRooms(),
  entries: [marker("eye", 2), marker("target", 6)],
  sights: [
    { id: "view/stage", from: ["eye"], to: ["target"], bound: "at-least", share: 0.8 },
    { id: "night", from: ["eye"], to: ["target"], bound: "at-most", share: 0.2,
      states: [{ time: "night" }] },
  ],
  axes: { time: ["day", "night"] }, choices: { time: "day" },
};

function place(compiler: AutoMovieCompiler) {
  const added = compiler.replace([saloonModel(), YARD]);
  assert.ok(added.success, JSON.stringify(added.success || added.errors));
  const built = compiler.environment.compile("yard");
  assert.ok(built.value, JSON.stringify(built.success || built.errors));
  return built.value;
}

function state(angle: number, from: number): IAutoMovieCompilerEnvironment.IState {
  return { path: DOOR, from, state: { leftSwing: [angle], rightSwing: [-angle] } };
}

function inspect(compiler: AutoMovieCompiler, environment: IAutoMovieCompiledEnvironment) {
  const sights = compiler.environment.sights(environment);
  assert.ok(sights.success);
  const faces = environment.spaces.filter((s) => s.path[s.path.length - 1] === "hall").map((s) => {
    const answer = compiler.environment.roomFaces({ environment, spaceId: s.id });
    assert.ok(answer.success);
    return answer.value;
  });
  const area = faces.map((room) => room.flatMap((face) => face.openings)
    .flatMap((opening) => opening.fill).reduce((sum, item) => sum + item.area, 0));
  const graph = compiler.environment.routeGraph(environment);
  assert.ok(graph.success);
  const layers = compiler.environment.spaceLayers(environment);
  assert.ok(layers.success);
  return { faces, area, sights: sights.value, graph: graph.value, layers: layers.value };
}

test("a prepared door keeps its model, sight findings and path selection beyond the session", () => {
  const work: string[] = [];
  const prepared = (() => {
    using compiler = new AutoMovieCompiler({
      capacity: 0,
      observe({ type, name }) { if (type === "execute") work.push(name); },
    });
    const rest = place(compiler);
    const api = compiler.environment;
    const foreign = api.preparePose!({ ...rest }, [DOOR]);
    const paths = [DOOR];
    const read = api.preparePose!(rest, paths);
    paths.pop();
    assert.ok(compiler.update({ ...YARD, sights: [] }).success);
    assert.deepEqual(api.sights("yard").value, []);
    return { api, read, foreign };
  })();
  const before = work.length;
  const refused = prepared.foreign({ states: [state(90, 0)] });
  assert.ok(!refused.success && refused.value === null);
  assert.equal(refused.errors[0]!.kind, "reference");
  using fresh = new AutoMovieCompiler();
  const rest = place(fresh);
  const changed = [state(90, 0)];
  for (const angle of [0, 90, 60, 30, 0]) {
    changed[0] = state(angle, 0);
    const actual = prepared.read({ states: changed });
    const expected = fresh.environment.pose({ environment: rest, states: changed });
    assert.deepEqual(actual, expected);
    assert.ok(actual.value && expected.value);
    assert.deepEqual(prepared.api.sights(actual.value), fresh.environment.sights(expected.value));
    assert.deepEqual(prepared.api.display(actual.value), fresh.environment.display(expected.value));
    assert.deepEqual(prepared.api.collisionWorld(actual.value), fresh.environment.collisionWorld(expected.value));
    if (!actual.success) Reflect.set(actual.errors[0]!, "reason", "changed by caller");
  }
  const partial = prepared.read({
    states: [state(60, 0), { ...state(90, 0), path: ["r1", ...SALOON] }],
    released: ["unknown"],
  });
  assert.ok(!partial.success && partial.value);
  assert.deepEqual(partial.errors.map((row) => row.segments), [["states", 1, "path"], ["released", 0]]);
  assert.equal(partial.value.key, fresh.environment.pose({ environment: rest, states: [state(60, 0)] }).value!.key);
  assert.equal(work.length, before);
});

test("retains named saloon poses and keyed sight answers across seeks and edits", () => {
  const layouts: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute" && name === "environment.layout") layouts.push(name);
    },
  });
  const rest = place(compiler);
  const states = [state(0, 0), state(30, 1), state(60, 1), state(90, 2), state(0, 3)];
  const frames = [0, 60, 90, 0];
  const keys = new Map<number, string>();
  const answers = new Map<number, ReturnType<typeof inspect>>();
  const diagnostics: unknown[] = [];
  let previous: IAutoMovieCompiledEnvironment = rest;
  const retained = new Map<number, IAutoMovieCompiledEnvironment>();
  for (const at of [0, 1, 2, 3, 2, 1, 0]) {
    const angle: number = frames[at]!;
    const posed: ReturnType<IAutoMovieCompilerEnvironment["pose"]> = compiler.environment.pose({ environment: previous, states, at });
    assert.ok(posed.value, JSON.stringify(posed.success || posed.errors));
    previous = posed.value;
    retained.set(angle, previous);
    const reading = inspect(compiler, previous);
    diagnostics.push({ at, angle, area: reading.area, sights: reading.sights,
      errors: posed.success ? [] : posed.errors.map((issue) => issue.reason) });
    using fresh = new AutoMovieCompiler();
    const baseline = fresh.environment.pose({ environment: place(fresh), states: [state(angle, 0)] });
    assert.ok(baseline.value);
    assert.deepEqual(reading, inspect(fresh, baseline.value));
    assert.deepEqual(posed.success ? [] : posed.errors, baseline.success ? [] : baseline.errors);
    assert.deepEqual(posed.warnings, baseline.warnings);
    assert.equal(previous.key, baseline.value.key);
    if (keys.has(angle)) assert.equal(previous.key, keys.get(angle));
    keys.set(angle, previous.key);
    answers.set(angle, reading);
  }
  const closed = answers.get(0)!;
  const half = answers.get(60)!;
  const open = answers.get(90)!;
  assert.equal(new Set(keys.values()).size, 3, JSON.stringify(diagnostics));
  assert.equal(closed.area.length, 2, JSON.stringify(diagnostics));
  assert.ok(closed.area[0]! > half.area[0]! && half.area[0]! > open.area[0]!, JSON.stringify(diagnostics));
  assert.deepEqual(closed.faces[1], half.faces[1]);
  assert.deepEqual(closed.faces[1], open.faces[1]);
  assert.deepEqual(closed.sights.map((s) => s.path), [["view/stage"]]);
  assert.deepEqual([closed, half, open].map((r) => r.sights[0]?.verdict),
    ["broken", "met", "met"], JSON.stringify(diagnostics));
  // Rest, then three distinct joint states. All repeated seeks hit the
  // original answers, including reads after a named source edit.
  const before = layouts.length;
  assert.equal(before, 4);
  for (const count of [4, 8]) {
    for (let i = 0; i < count; ++i) {
      const at = i % 4;
      const cached = compiler.environment.pose({ environment: rest, states, at });
      assert.ok(cached.value);
      assert.equal(cached.value.key, keys.get(frames[at]!));
      assert.deepEqual(inspect(compiler, cached.value), answers.get(frames[at]!));
    }
    assert.equal(layouts.length, before);
  }
  const named = compiler.environment.sights("yard");
  assert.ok(!named.success);
  assert.deepEqual(named.value, closed.sights);
  assert.ok(compiler.update({ ...YARD, sights: [] }).success);
  assert.deepEqual(compiler.environment.sights("yard").value, []);
  assert.deepEqual(inspect(compiler, rest), closed);
  for (const [angle, snapshot] of retained)
    assert.deepEqual(inspect(compiler, snapshot), answers.get(angle));
  const again = compiler.environment.pose({ environment: retained.get(90)!, states, at: 1 });
  assert.ok(again.value);
  assert.deepEqual(inspect(compiler, again.value), half);
  const unknown = compiler.environment.sights({ ...previous });
  assert.ok(!unknown.success && unknown.value === null);
  const invalid = compiler.environment.pose({
    environment: rest, states: [state(90, 0), { path: ["bad/path"], state: {} }],
  });
  assert.ok(!invalid.success && invalid.value);
  assert.deepEqual(inspect(compiler, invalid.value), open);
  assert.equal(layouts.length, before + 1);
});
