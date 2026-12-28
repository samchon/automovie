import type { IAutoMovieEnvironmentCoupling, IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentLayout } from "./environmentLayout";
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
  return { faults, told, moves, preparations: () => preparations };
}

/** The gate opens with the leaf of the car, while that stands at the upper stop. */
const opens: IAutoMovieEnvironmentCoupling = {
  type: "sum", range: { least: 0, most: 0 },
  terms: [{ coordinate: { thing: ["gate"], joint: "leaf" }, factor: 1 }, {
    coordinate: { thing: ["hoist", "stops", "high"], joint: "cab" }, times: { thing: ["hoist", "cab"], joint: "leaf" }, factor: -1,
    table: { rows: [{ at: -0.2, value: 0 }, { at: 0, value: 1 }, { at: 0.2, value: 0 }] },
  }],
};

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
