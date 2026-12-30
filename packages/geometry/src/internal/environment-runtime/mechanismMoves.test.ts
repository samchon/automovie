import type { IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentCoupling, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
import { environmentStates } from "./environmentStates";
import { mechanismMoves } from "./mechanismMoves";
import { placedModelPath } from "./placedModelPath";

type Path = readonly [string, ...string[]];

/** A hoist with stops at 0 and 4 m, whose car has one leaf, and a gate with one that stands beside it. */
function hoist(couplings: readonly IAutoMovieEnvironmentCoupling[]) {
  const model = { type: "reference", target: "model", id: "box" } as const;
  const rotation = { x: 0, y: 0, z: 0, w: 1 };
  const scale = { x: 1, y: 1, z: 1 };
  // The layout reads no more of a publication and its scene than this.
  const box = {
    publication: { key: "box", model: { id: "box", surfaces: {}, material: "wood", affordances: [] } },
    scene: { id: "box", name: null, materials: [],
      parts: [{ id: "box", name: null, material: null, attachedBone: null, geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
        transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation, scale } }],
      affordances: [{ id: "deck", extent: null, width: 1, depth: 0.8, frame: { translation: { x: 0, y: 1, z: 0 }, rotation, scale } }] },
    joints: [{ id: "leaf", parent: null, kind: "slider", rest: { translation: { x: 0, y: 0, z: 0 }, rotation, scale }, parts: [],
      axes: [{ channel: "travel", unit: "m", direction: { x: 1, y: 0, z: 0 }, range: [0, 0.5] }] }],
    fixed: [], laws: [], solids: {},
  } as unknown as IEnvironmentInput.IModel;
  const models: IEnvironmentInput["models"] = { next: new Map() };
  for (const owner of ["hoist", "gate"]) pathNode(models, placedModelPath(owner, model)).value = box;
  const landing = { depth: 1, thickness: 0.1, finish: { color: "#888888" } };
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout({ scope: [], models, source: { type: "environment", id: "yard", couplings, entries: [
    { type: "place", id: "hoist", content: { type: "carrier", way: { direction: { x: 0, y: 1, z: 0 } }, cars: [{ id: "cab", model, rest: "low" }],
      stops: [{ id: "low", at: 0, site: "deck", gap: 0.2, landing }, { id: "high", at: 4, site: "deck", gap: 0.2, landing }] } },
    { type: "place", id: "gate", place: { offset: { x: 5, y: 0, z: 0 } }, content: { type: "object", model } },
  ] } }, digestTestContent, (fault) => { faults.push(fault); });
  const told: string[] = [];
  let preparations = 0;
  const mechanism = {
    ...state.mechanism,
    joints: new Proxy(state.mechanism.joints, {
      get(target, key, receiver) {
        if (key === "map") ++preparations;
        return Reflect.get(target, key, receiver);
      },
    }),
  };
  const read = mechanismMoves(mechanism);
  const moves = (...asked: readonly (readonly [Path, IAutoMovieModelReader.IState])[]) => new Map(
    read(asked.map(([path, joints]) => ({ path, state: joints })), ({ message }) => { told.push(message); })
      .map((move) => [move.path.join("/"), move] as const));
  return { faults, told, moves, state, read, preparations: () => preparations };
}

/** The gate opens with the leaf of the car, while that stands at the upper stop. */
const opens: IAutoMovieEnvironmentCoupling = {
  type: "sum", range: { least: 0, most: 0 },
  terms: [{ coordinate: { thing: ["gate"], joint: "leaf" }, factor: 1 }, {
    coordinate: { thing: ["hoist", "stops", "high"], joint: "cab" }, times: { thing: ["hoist", "cab"], joint: "leaf" }, factor: -1,
    table: { rows: [{ at: -0.2, value: 0 }, { at: 0, value: 1 }, { at: 0.2, value: 0 }] },
  }],
};

test("joint findings follow the first applicable declaration even when a later row wins", () => {
  type State = IAutoMovieCompilerEnvironment.IState;
  const late: State = { path: ["hoist", "cab"], from: 2, state: { leaf: [0.4], hatch: [1] } };
  const gate: State = { path: ["gate"], from: 0, state: { latch: [1] } };
  const early: State = { path: ["hoist", "cab"], from: 1, state: { leaf: [0.1], hatch: [1] } };
  const tie: State = { path: ["hoist", "cab"], from: 2, state: { leaf: [0.3], hatch: [1] } };
  const { state, read } = hoist([opens]);
  const { select } = environmentStates(state.layout.placements, state.mechanism.ways);
  const times: number[] = [0, 1, 2].flatMap((at) => [adjacentFloat64(at, false), at, adjacentFloat64(at, true)]);
  const cabError: string = "Unknown joint hatch of hoist/cab";
  const gateError: string = "Unknown joint latch of gate";
  for (const declarations of [[late, gate, early], [late, gate, early, tie]]) {
    const rows = Object.freeze(declarations.map((row) =>
      Object.freeze({ ...row, path: Object.freeze(row.path) })));
    for (const at of [...times, ...times.slice().reverse()]) {
      const winner: State = rows[3] ?? late;
      const expected: State[] = at < 0 ? [] : at < 1 ? [gate] : at < 2 ? [gate, early] : [winner, gate];
      const selected: readonly State[] = select(rows, at);
      assert.deepEqual(selected, expected);
      assert.deepEqual(selected, select(declarations, at));
      const errors: string[] = [];
      const moved = read(selected, ({ message }) => errors.push(message));
      assert.deepEqual(errors, at < 0 ? [] : at < 1 ? [gateError] : at < 2 ? [gateError, cabError] : [cabError, gateError]);
      const fresh = hoist([opens]);
      assert.deepEqual(moved, fresh.read(expected, ({ message }) => fresh.told.push(message)));
      assert.deepEqual(errors, fresh.told);
    }
  }
});

test("binds immutable timelines once and replays future failures on forward and random seeks", () => {
  type State = IAutoMovieCompilerEnvironment.IState;
  const { state } = hoist([]);
  const { select } = environmentStates(state.layout.placements, state.mechanism.ways);
  for (const count of [32, 64]) {
    let reads = 0;
    const rows: State[] = Array.from({ length: count }, (_, i) => ({
      path: i % 3 === 0 ? ["hoist", "cab"] : ["gate"], from: (i * 17) % count, state: { leaf: [i / 128] },
    }));
    rows.splice(1, 0, { path: ["hoist/cab"], from: 1000, state: {} });
    rows.push({ path: ["absent"], from: 2000, state: {} }, { path: ["gate"], state: { leaf: [0] } });
    const observe = (input: readonly State[]) => new Proxy(input, {
      get(target, key, receiver) {
        if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
        return Reflect.get(target, key, receiver);
      },
    });
    const stable = observe(Object.freeze(rows.map((row) =>
      Object.freeze({ ...row, path: Object.freeze(row.path) }))));
    const mutable = observe(rows);
    const times = Array.from({ length: count }, (_, i) => i);
    const seeks = [...times, ...times.slice().reverse(), ...times.map((i) => i * 11 % count)];
    const ask = (input: readonly State[], at: number) => {
      const errors: [number, string][] = [];
      const held = select(input, at, (index, reason) => errors.push([index, reason]));
      return { held, errors };
    };
    const expected = seeks.map((at) => ask(mutable, at));
    assert.ok(reads > rows.length);
    reads = 0;
    assert.deepEqual(seeks.map((at) => ask(stable, at)), expected);
    assert.deepEqual(expected[0]!.errors, [[1, "Unknown placement hoist/cab"], [count + 1, "Unknown placement absent"]]);
    assert.throws(() => select(stable, 0), /Unknown placement hoist\/cab/);
    assert.ok(reads <= rows.length, `${reads} reads for ${rows.length} rows`);
    rows[1] = { path: ["gate"], from: 0, state: { leaf: [0.25] } };
    assert.equal(ask(mutable, 0).errors.length, 1);
  }
});

test("shallow freezing never hides mutations of path, time, state or a getter", () => {
  const { state } = hoist([]);
  const { select } = environmentStates(state.layout.placements, state.mechanism.ways);
  const path: [string] = ["gate"];
  const pose = { leaf: [0.2] };
  let from = 0;
  const row = Object.freeze({ path: Object.freeze(["gate"] as const), get from() { return from; }, state: pose });
  const changing = Object.freeze({ path, state: pose, from: 1 });
  const stable = Object.freeze({ path: row.path, state: pose, from: 1 });
  const rows = Object.freeze([row, stable]);
  assert.deepEqual(select(rows, 0), [row]);
  from = 3;
  assert.deepEqual(select(rows, 0), []);
  const paths = Object.freeze([changing, stable]);
  assert.deepEqual(select(paths, 1), [stable]);
  path[0] = "missing";
  assert.throws(() => select(paths, 0), /Unknown placement missing/);
  path[0] = "gate";
  const timeline = Object.freeze([stable, Object.freeze({ ...stable, from: 2 })]);
  assert.deepEqual(select(timeline, 1), [stable]);
  pose.leaf[0] = 0.3;
  assert.deepEqual(select(timeline, 2)[0]!.state, { leaf: [0.3] });
});

test("one mechanism prepares its joints once across changing route questions", () => {
  const counts = [4, 8].map((n) => {
    const retained = hoist([opens]);
    for (let i = 0; i < n; ++i) {
      const ask = (fixture: ReturnType<typeof hoist>) =>
        fixture.moves([["hoist"], { cab: [i % 2 ? 4 : 0] }], [["hoist", "cab"], { leaf: [i / (2 * n)] }]);
      assert.deepEqual(ask(retained), ask(hoist([opens])));
    }
    assert.deepEqual(retained.told, []);
    return retained.preparations();
  });
  assert.deepEqual(counts, [1, 1]);
});

test("a joint of a place follows those of other things there by the law of a model", (): void => {
  const { faults, told, moves } = hoist([opens]);
  assert.deepEqual(faults.map(({ message }) => message), []);
  const leaf = (move: { readonly state: IAutoMovieModelReader.IState } | undefined): number | undefined => move?.state.leaf?.[0];
  const up = moves([["hoist", "stops", "high"], { cab: [0] }], [["hoist", "cab"], { leaf: [0.4] }]);
  assert.deepEqual([...up.keys()].sort(), ["gate", "hoist/cab"]);
  assert.equal(up.get("hoist/cab")?.frame?.position.y, 4);
  assert.deepEqual([leaf(up.get("hoist/cab")), leaf(up.get("gate"))], [0.4, 0.4]);
  // The carrier's own count means the same place, and one between two rows is read between them.
  const near = moves([["hoist"], { cab: [3.9] }], [["hoist", "cab"], { leaf: [0.4] }]);
  assert.ok(Math.abs(leaf(near.get("gate"))! - 0.2) < 1e-9);
  // Far from the stop the gate stays shut, and a car that is not asked stays where it rests.
  const down = moves([["hoist", "cab"], { leaf: [0.4] }]);
  assert.equal(leaf(down.get("gate")), 0);
  assert.equal(down.get("hoist/cab")?.frame, undefined);
  assert.deepEqual(told, []);
});

test("a state that names a follower or no joint is told, and nothing else moves", (): void => {
  const { told, moves } = hoist([opens]);
  moves([["gate"], { leaf: [0.4] }]);
  moves([["hoist", "cab"], { hatch: [1] }]);
  assert.deepEqual(told, ["Drive yard/hoist/stops/high/cab and yard/hoist/cab/leaf instead of yard/gate/leaf", "Unknown joint hatch of hoist/cab"]);
  assert.deepEqual([...hoist([]).moves([["gate"], { leaf: [0.4] }]).entries()], [["gate", { path: ["gate"], state: { leaf: [0.4] } }]]);
});

test("a coupling that cannot hold is told at its place, and the others stay", (): void => {
  const leaf = { thing: ["hoist", "cab"], joint: "leaf" };
  const gate = { thing: ["gate"], joint: "leaf" };
  const goes = (
    follower: IAutoMovieEnvironmentCoupling.IJoint, leader: IAutoMovieEnvironmentCoupling.IJoint, ratio: number = 1,
  ): IAutoMovieEnvironmentCoupling =>
    ({ type: "sum", terms: [{ coordinate: follower, factor: 1 }, { coordinate: leader, factor: -ratio }], range: { least: 0, most: 0 } });
  const { faults, moves } = hoist([
    goes({ thing: ["gate"], joint: "wing" }, leaf),
    goes(gate, { thing: ["gone"], joint: "leaf" }),
    goes(gate, leaf),
    goes(leaf, gate),
    goes(gate, leaf, 0.5),
  ]);
  assert.deepEqual(faults.map(({ segments }) => segments), [0, 1, 3, 4].map((i) => ["couplings", i]));
  assert.deepEqual(faults[0]!.feasible, { kind: "alternatives", values: ["leaf"] });
  assert.match(faults[2]!.message, /^Cyclic transmission/);
  assert.deepEqual(moves([["hoist", "cab"], { leaf: [0.3] }]).get("gate")?.state, { leaf: [0.3] });
});
