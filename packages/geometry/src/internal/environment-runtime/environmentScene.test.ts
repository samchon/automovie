import type {
  IAutoMovieAffordance, IAutoMovieCompiledEnvironment, IAutoMovieCompilerEnvironment, IAutoMovieRoutePlan, IAutoMovieSurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { planRoute } from "../route-plan/planRoute";
import { digestTestContent } from "../test/model/digestTestContent";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentScene } from "./environmentScene";
import { environmentShape } from "./environmentShape";
import { environmentStates } from "./environmentStates";
import { groundShape } from "./groundShape";
import type { IEnvironmentState } from "./IEnvironmentState";
import { layGround } from "./layGround";

const walker: IAutoMovieRoutePlan.IBody = {
  shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.3, halfLength: 0.55, transform: environmentFrame({ x: 0, y: 0.85, z: 0 }) }],
  contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.5, step: 0.2, gap: 0.1,
};
const go = (scene: IAutoMovieRoutePlan.IProps["scene"], from: number, to: number) => planRoute({
  scene, body: walker, spacing: 0.2, most: 10_000,
  from: { position: { x: 0, y: 0, z: from } }, to: { position: { x: 0, y: 0, z: to } },
});
const tile = (id: string, z: number, more: Partial<IAutoMovieSurface> = {}): IEnvironmentState.IPatch =>
  environmentPatch("yard", "yard", { id, kind: "floor", height: { kind: "constant", value: 0 }, polygon: [
    { x: -1, y: 0, z }, { x: 1, y: 0, z }, { x: 1, y: 0, z: z + 2 }, { x: -1, y: 0, z: z + 2 },
  ], ...more }, environmentFrame(), true);

test("a route leaves over a ground only once that ground is available", (): void => {
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("bridge", -1, { availableStart: 5 }), tile("far", 1)];
  const state = { patches, grounds: [], collisions: patches.map((patch) => groundShape(patch, digestTestContent)) };
  const early = go(environmentScene(state, 4, new Map()), -2, 2);
  assert.ok(!early.success);
  assert.equal(early.errors[0]!.limit, "gap");
  const open = go(environmentScene(state, 5, new Map()), -2, 2);
  assert.ok(open.success);
  assert.ok(Math.abs(open.value.length - 4) < 1e-9);
});

test("a route joins the grounds of two places by the walker's own step and gap", (): void => {
  const crossing = (rise: number, apart: number) => {
    const patches: IEnvironmentState.IPatch[] = [tile("near", -2), environmentPatch("deck", "deck", { id: "far", kind: "floor",
      height: { kind: "constant", value: rise }, polygon: [{ x: -1, y: 0, z: apart }, { x: 1, y: 0, z: apart },
        { x: 1, y: 0, z: 2 }, { x: -1, y: 0, z: 2 }] }, environmentFrame(), true)];
    return go(environmentScene({ patches, grounds: [], collisions: patches.map((patch) => groundShape(patch, digestTestContent)) }, 0, new Map()), -1, 1);
  };
  // The walker takes a step of 0.2 m and a gap of 0.1 m.
  assert.deepEqual([crossing(0.15, 0), crossing(0.25, 0), crossing(0, 0.08), crossing(0, 0.15)].map(({ success }) => success),
    [true, false, true, false]);
});

test("a moved placement stands with its moved solids alone", (): void => {
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("middle", -1), tile("far", 1)];
  const gate = (x: number) => environmentShape("yard/gate", "leaf", 0, environmentFrame({ x, y: 1, z: 0 }),
    { id: "leaf", material: "", kind: "box", halfExtents: { x: 1, y: 1, z: 0.05 }, transform: environmentFrame() }, false, null);
  const state = { patches, grounds: [], collisions: [...patches.map((patch) => groundShape(patch, digestTestContent)), gate(0)] };
  assert.ok(!go(environmentScene(state, 0, new Map()), -2, 2).success);
  assert.ok(go(environmentScene(state, 0, new Map([["yard/gate", [gate(3)]]])), -2, 2).success);
});

test("a deck carries only where its hinge has laid it down", (): void => {
  const deck: IEnvironmentState.IGround = { entryId: "yard/bridge", spaceId: "yard/bridge", site: "deck", walkable: true, depth: 0,
    surface: { id: "deck", kind: "site", height: { kind: "constant", value: 0 }, polygon: [
      { x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 2 }, { x: -1, y: 0, z: 2 }] } };
  // The hinge at the near end raises the far one.
  const raised = (degrees: number) => {
    const half: number = -degrees * Math.PI / 360;
    const site: IAutoMovieAffordance = { id: "deck", extent: null, width: 2, depth: 2, frame: {
      translation: { x: 0, y: Math.sin(-2 * half), z: Math.cos(-2 * half) },
      rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) }, scale: { x: 1, y: 1, z: 1 } } };
    // The area lies about the middle of the site.
    return layGround({ ...deck, surface: { ...deck.surface, polygon: deck.surface.polygon.map((p) => ({ ...p, z: p.z - 1 })) } },
      environmentFrame({ x: 0, y: 0, z: -1 }), [site]);
  };
  const level = raised(0)!;
  assert.deepEqual(level.support.boundary.map(({ x, y, z }) => [x, y + 0, z]), [[-1, 0, -1], [1, 0, -1], [1, 0, 1], [-1, 0, 1]]);
  assert.equal(level.depth, 0);
  assert.deepEqual([raised(90), raised(120), layGround(deck, environmentFrame(), [])], [null, null, null]);
  const patches: IEnvironmentState.IPatch[] = [tile("near", -3), tile("far", 1)];
  const collisions = patches.map((patch) => groundShape(patch, digestTestContent));
  const over = (patch: IEnvironmentState.IPatch | null) => go(environmentScene({ patches, grounds: [deck], collisions }, 0,
    new Map([["yard/bridge", patch ? [groundShape(patch, digestTestContent)] : []]])), -2, 2).success;
  assert.deepEqual([raised(0), raised(60), raised(90)].map(over), [true, false, false]);
  // The ground at rest goes with the rest of the placement.
  const rested = { patches: [...patches, level], grounds: [deck], collisions: [...collisions, groundShape(level, digestTestContent)] };
  assert.ok(go(environmentScene(rested, 0, new Map()), -2, 2).success);
  assert.ok(!go(environmentScene(rested, 0, new Map([["yard/bridge", []]])), -2, 2).success);
});

test("the latest state that has come holds for a placement", (): void => {
  type Placement = IAutoMovieCompiledEnvironment["placements"][number];
  const placement = (path: Placement["path"], model: Placement["model"]): Placement => ({
    id: path.join("/"), entryId: path[0], path, iterations: [], frame: environmentFrame(), model, formKey: "", bounds: null,
    anchored: true, anchoredParts: [],
  });
  const door: Placement = placement(["house", "door"], { key: "door" } as Placement["model"]);
  const wall: Placement = placement(["house", "wall"], null);
  const states: IAutoMovieCompilerEnvironment.IState[] = [
    { path: ["house", "door"], state: { hinge: [90] }, from: 3 },
    { path: ["house", "door"], state: { hinge: [0] }, from: 8 },
    { path: ["house", "door"], state: { hinge: [10] } },
  ];
  const at = (second: number) => environmentStates([door, wall], states, second).get(door);
  assert.deepEqual([at(0), at(3), at(7.9), at(8)], [{ hinge: [10] }, { hinge: [90] }, { hinge: [90] }, { hinge: [0] }]);
  assert.equal(environmentStates([door], states.slice(0, 2), 2).size, 0);
  assert.throws(() => environmentStates([door], [{ path: ["house"], state: {} }], 0), RangeError);
  assert.throws(() => environmentStates([wall], [{ path: ["house", "wall"], state: {} }], 0), RangeError);
});

test("a route goes over a passage only in the direction that its declaration allows", (): void => {
  const post = { type: "mass", finish: { color: "#888888" }, height: 1,
    outline: { type: "rectangle", x: 5, z: 0, width: 1, depth: 1 } } as const;
  const ways = (direction: "from-to" | "to-from" | undefined) => {
    const state = environmentLayout({ scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
      { id: "a", type: "place", content: post },
      { id: "b", type: "place", place: { offset: { x: 0, y: 0, z: 4 } }, content: post },
      { id: "span", type: "connect", content: { type: "passage", from: ["a"], to: ["b"], ...(direction ? { direction } : {}),
        width: 1, form: { type: "bridge", thickness: 0.2 }, finish: { color: "#ffffff" } } },
    ] } }, digestTestContent, (fault) => assert.fail(fault));
    const scene = environmentScene(state, 0, new Map());
    return [go(scene, 0.5, 3.5), go(scene, 3.5, 0.5)];
  };
  assert.deepEqual(ways(undefined).map(({ success }) => success), [true, true]);
  assert.deepEqual(ways("to-from").map(({ success }) => success), [false, true]);
  const [ahead, back] = ways("from-to");
  assert.ok(ahead!.success && !back!.success);
  assert.equal(back!.errors[0]!.kind, "blocked");
  assert.equal(back!.errors[0]!.limit, "direction");
});
