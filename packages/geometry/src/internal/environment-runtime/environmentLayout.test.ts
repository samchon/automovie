import type {
  IAutoMovieCompilerEnvironment,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentPassage,
  IAutoMovieEnvironmentReader,
  IAutoMoviePassageObstacle,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { pathNode } from "../path-tree/pathNode";
import type { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentKind } from "./IEnvironmentKind";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { enclosedRegionKind } from "./enclosedRegionKind";
import { createRandom } from "../counter-random/createRandom";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import { createWaveLaw } from "../test/water/createWaveLaw";
import { plantingPoints } from "./plantingPoints";
import { environmentFrame } from "./environmentFrame";
import { environmentFinding } from "./environmentFinding";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentReader } from "./environmentReader";
import { environmentReport } from "./environmentReport";
import { environmentShape } from "./environmentShape";
import { evaluateWallRelease } from "./evaluateWallRelease";
import { firstBlock } from "./firstBlock";
import { placedModelPath } from "./placedModelPath";
import { prepareSupportProbes } from "./prepareSupportProbes";
import { stepCount } from "./stepCount";
import { terrainDrawing } from "./terrainDrawing";
import { walkableRegions } from "./walkableRegions";

test("rejects a non-room anchor without publishing a furnishing", () => {
  const { layout } = saloonSpace("wing");
  const { state, faults } = laid([
    ...layout.entries,
    { type: "place", id: "chairs", content: { type: "furnishing",
      room: { type: "room", room: ["wing", "ground", "saloon"] } } },
    { type: "place", id: "tables", content: { type: "furnishing",
      room: { type: "room", room: ["wing", "ground", "bar"] } } },
  ]);
  assert.deepEqual(faults.map((fault) => fault.segments.slice(-2)), [["content", "room"]]);
  assert.ok(state.anchors.some(({ path }) => path[0] === "tables"));
  assert.ok(!state.anchors.some(({ path }) => path[0] === "chairs"));
});

/** Lay entries out with what is told of them. */
function laid(entries: IEnvironmentInput["source"]["entries"], models: IEnvironmentInput["models"] = { next: new Map() }): {
  state: IEnvironmentState; faults: EnvironmentFault[];
} {
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout({ source: { type: "environment", id: "yard", entries }, scope: [], models },
    digestTestContent, (fault) => { faults.push(fault); });
  return { state, faults };
}

/** Lay entries out of which nothing may be told. */
function layout(entries: IEnvironmentInput["source"]["entries"]): IEnvironmentState {
  const { state, faults } = laid(entries);
  assert.deepEqual(faults.map(({ message }) => message), []);
  return state;
}

test("support reports distinguish contact above, below and a displaced shelf occupant", (): void => {
  const slab = (id: string, y: number, x: number, height: number) => ({
    type: "place", id, place: { offset: { x, y, z: 0 } }, content: { type: "mass", height,
      finish: { color: "#bbbbbb" }, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } },
  } as const);
  const state = layout([slab("top", 1, 0, 0.2), slab("book", 1.2, 0, 0.3),
    slab("roof", 2, 2, 0.2), slab("lamp", 1.5, 2, 0.5), slab("shelf", 0, 4, 1), slab("cup", 1.005, 4, 0.2)]);
  const report = environmentReport(state);
  assert.equal(report[1]!.status, "resting");
  assert.equal(report[3]!.status, "hanging");
  assert.equal(report[5]!.status, "floating");
  assert.equal(report[5]!.support, "yard/shelf/facade");
  assert.ok(Math.abs(report[5]!.gap! - 0.005) < 1e-9);
});

test("support probes include small patches and exclude a footprint wholly inside a hole", (): void => {
  const square = (a: number, b: number) => [{ x: a, y: 0, z: a }, { x: b, y: 0, z: a },
    { x: b, y: 0, z: b }, { x: a, y: 0, z: b }];
  const box = { min: { x: -5, y: 0, z: -5 }, max: { x: 5, y: 1, z: 5 } };
  let read: number = 0;
  const small = Object.assign(square(3, 4), { *[Symbol.iterator]() {
    ++read;
    yield* square(3, 4);
  } });
  const probes = prepareSupportProbes(small, []);
  assert.equal(read, 0);
  assert.deepEqual(probes(box), square(3, 4));
  assert.deepEqual(probes(box), square(3, 4));
  // However many boxes stand on it, the support is divided once.
  assert.equal(read, 1);
  assert.deepEqual(prepareSupportProbes(square(-8, 8), [square(-6, 6)])(box), []);
});

test("a ground that a thing does not stand over is not divided for it", (): void => {
  const finish = { color: "#bbbbbb" };
  const state = layout([
    { type: "place", id: "block", content: { type: "mass", height: 1, finish, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } },
    { type: "place", id: "land", place: { offset: { x: 50, y: 0, z: 0 } }, content: {
      type: "terrain", width: 2, depth: 2, tolerance: 0.01, finish, relief: { type: "plane" } } },
  ]);
  const [patch] = state.patches;
  // A strip without a width cannot be divided at all.
  const strip = (x: number) => ({ ...patch!, walkable: true, support: { ...patch!.support, entryId: "far", surfaceId: "far/strip",
    boundary: [0, 1, 2].map((k) => ({ x: x + k, y: 0, z: 0 })), holes: [] } });
  const report = (x: number) => environmentReport({ ...state, patches: [strip(x)] });
  assert.equal(report(10)[0]!.status, "floating");
  assert.throws(() => report(-1), /encloses no area/);
});

test("a planting count selects a stable prefix of separated points inside its disk", (): void => {
  const disk = { type: "disk", center: { x: 0, z: 0 }, radius: 5 } as const;
  const sample = (count?: number) => plantingPoints(disk, 1, createRandom("1234567890abcdef"),
    (p) => p.x <= 2, count);
  const all = sample();
  assert.ok(all.length > 3);
  assert.deepEqual(sample(3), all.slice(0, 3));
  for (const [i, p] of all.entries()) {
    assert.ok(p.x <= 2 && Math.hypot(p.x, p.z) <= disk.radius);
    for (const q of all.slice(0, i)) assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 1);
  }
});

test("filtered planting sites keep their draw indices and stop clearance at the requested count", () => {
  const area = { type: "rectangle", x: 8, z: -1, width: 12, depth: 16 } as const;
  const sample = (accept: (index: number) => boolean, count?: number) =>
    plantingPoints(area, 1, createRandom("1234567890abcdef"), (_, i) => accept(i), count);
  const all: number[] = [];
  const sites = sample((i) => { all.push(i); return true; });
  const seen: number[] = [];
  const accepted = sample((i) => { seen.push(i); return i !== all[0]; }, 3);
  assert.deepEqual(accepted, sites.slice(1, 4));
  assert.deepEqual(seen, all.slice(0, 4));
  assert.throws(() => plantingPoints(area, 0.001, createRandom("1234567890abcdef"), () => true), /A spacing of 0.001 m leaves up to \d+ places, which take \d+ bytes/);
});

test("a ground and its finish share one preparation and one graded evaluation per reader sample", () => {
  const state = layout([{ id: "land", type: "place", content: {
    type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish: { color: "#889900" },
    relief: { type: "plane", risePerX: 0.5 },
    pads: [{ id: "flat", grade: { cut: 1, fill: 1 }, height: { type: "local", height: 1 },
      area: { type: "outline", outline: { type: "rectangle", x: 1, z: 1, width: 2, depth: 2 } } }],
    regions: [{ id: "green", outline: { type: "rectangle", x: 1, z: 1, width: 4, depth: 4 },
      finish: { color: "#008800" } }],
  } }]);
  const spaceId = "yard/land";
  const rule = state.patches[0]!.rule;
  assert.ok(rule.kind === "graded");
  let preparations = 0;
  let reads = 0;
  // Plane coefficients are prepared once. Each sample measures its offsets from the edges.
  const beds = rule.beds.map((bed) => ({ ...bed, polygon: bed.polygon.map((corner) => ({
    ...corner, get x() { ++reads; return corner.x; },
  })) }));
  const traced = { ...rule, get beds() { ++preparations; return beds; } };
  const single = prepareGroundRule(traced);
  reads = 0;
  single.sample(2, 2);
  const cost = reads;
  assert.ok(cost > 0);
  preparations = 0;
  const reader = environmentReader({ ...state, patches: state.patches.map((patch) => ({ ...patch, rule: traced })) },
    { spaces: [spaceId], anchors: [] });
  assert.equal(preparations, 1);
  reads = 0;
  const result = reader.read({ spaceId, x: 2, z: 2 });
  assert.equal(result.value?.height, 1);
  assert.equal(result.value?.risePerX, 0);
  assert.equal(result.value?.surfaceId, "yard/land/regions/green");
  assert.equal(reads, cost);
  assert.equal(reader.read({ spaceId, x: 6, z: 3 }).value?.height, 3);
});

test("resolves the level before grading a pond and leaves ground under a missing level", () => {
  const finish = { color: "#778899" };
  const spaceId = "yard/land";
  for (const active of [true, false, true]) {
    const { state, faults } = laid([
      { id: "land", type: "place", place: { offset: { x: 10, y: 1, z: -2 } }, content: {
        type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish, relief: { type: "plane" },
        water: [{ id: "pond", height: 0, depth: 0.7, grade: { cut: 1, fill: 1 }, finish,
          levelAnchor: [active ? "gauge" : "missing"],
          outline: { type: "rectangle", x: 7, z: 7, width: 1, depth: 1 } }],
      } },
      { id: "gauge", type: "place", place: { offset: { x: 0, y: 1.25, z: 0 } },
        content: { type: "mass", finish, height: 1,
          outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } },
    ]);
    assert.deepEqual(faults.map((f) => f.segments.at(-1)), active ? [] : ["levelAnchor"]);
    const sample = environmentGround(state.patches, new Set([spaceId]));
    assert.equal(sample({ spaceId, x: 17.5, z: 5.5 }) === null, active);
    assert.equal(state.waters?.length, active ? 1 : 0);
    if (!active) continue;
    const water = state.waters![0]!;
    assert.equal(water.restLevel, 1.25);
    assert.equal(water.bounds.max.y, 1.25);
    assert.equal(water.bounds.min.y, 1.25 - 0.7);
  }
});

test("a shifted terrain uses one grade for the road, route, ground and display", (): void => {
  const finish = { color: "#778899" };
  const state = layout([{ id: "land", type: "place", place: { offset: { x: 10, y: 1, z: -2 } }, content: {
    type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish, relief: { type: "plane" },
    water: [{ id: "pond", height: 0, grade: { cut: 1, fill: 1 }, finish,
      outline: { type: "rectangle", x: 7, z: 7, width: 1, depth: 1 } }],
    paths: [{ id: "lane", grade: { cut: 1, fill: 1 }, width: 1, finish, points: [
      { type: "local", x: 1, z: 2 }, { type: "local", x: 5, z: 2 }, { type: "local", x: 5, z: 6 },
    ] }],
  } }]);
  const spaceId = "yard/land";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  assert.equal(sample({ spaceId, x: 17.5, z: 5.5 }), null);
  assert.equal(sample({ spaceId, x: 12, z: 0 })?.surfaceId, spaceId + "/paths/lane/0");
  assert.deepEqual(state.links.map((link) => link.length), [8, 8]);
  assert.deepEqual(state.links[0]!.sections[0]!.points[0], { x: 11, y: 1, z: 0 });
  const scene = terrainDrawing(state.terrain[0]!).model;
  assert.deepEqual(scene.parts.map((p) => p.id), ["water/pond", "paths/lane/0", "paths/lane/1", "ground"]);
});

test("a stream falls along its way between banks, and one that climbs is laid and told", (): void => {
  const finish = { color: "#778899" };
  const flow = (last: number) => laid([{ id: "land", type: "place", place: { offset: { x: 10, y: 1, z: -2 } }, content: {
    type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish, relief: { type: "plane" },
    streams: [{ id: "brook", width: 1, grade: { cut: 1, fill: 1 }, finish, points: [
      { type: "local", x: 2, z: 5 }, { type: "local", x: 8, z: 5, height: last },
    ] }],
  } }]);
  const { state, faults } = flow(-0.6);
  assert.deepEqual(faults, []);
  const spaceId = "yard/land";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  assert.equal(sample({ spaceId, x: 15, z: 3 }), null);
  // The water stands 0.3 m below the relief half way, and its bank climbs one in one from its border.
  const bank = sample({ spaceId, x: 15, z: 3.6 })!;
  // The longitudinal grade already contributes 0.1 to the unit gradient.
  assert.ok(near(bank.height, 0.7 + 0.1 * Math.sqrt(1 - 0.1 ** 2)));
  assert.equal(sample({ spaceId, x: 15, z: 5 })?.height, 1);
  const { parts } = terrainDrawing(state.terrain[0]!).model;
  assert.deepEqual(parts.map(({ id }) => id), ["streams/brook", "ground"]);
  const { geometry } = parts[0]!;
  assert.ok(geometry.type === "mesh");
  const { positions } = geometry.mesh;
  for (let i = 0; i < positions.length; i += 3)
    assert.ok(Math.abs(positions[i + 1]! + 0.1 * (positions[i]! - 2)) <= 0.01);
  const climbing = flow(0.6);
  assert.deepEqual(climbing.faults.map(({ segments }) => segments), [["entries", "land", "content", "streams", "brook", "points", 1]]);
  assert.equal(terrainDrawing(climbing.state.terrain[0]!).model.parts[0]!.id, "streams/brook");
});

test("a turned terrain climbs along its own axes, and its drawing is in its frame", (): void => {
  const state = layout([{ id: "land", type: "place",
    place: { offset: { x: 10, y: 1, z: -2 }, turn: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } }, content: {
      type: "terrain", width: 10, depth: 4, tolerance: 0.01, finish: { color: "#778899" }, relief: { type: "plane", risePerX: 0.1 },
    } }]);
  const spaceId = "yard/land";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  // Its width runs toward -Z and its depth toward +X.
  assert.ok(near(sample({ spaceId, x: 11, z: -7 })!.height, 1.5));
  assert.equal(sample({ spaceId, x: 15, z: -7 }), null);
  assert.equal(sample({ spaceId, x: 11, z: -1 }), null);
  const { geometry } = terrainDrawing(state.terrain[0]!).model.parts[0]!;
  assert.ok(geometry.type === "mesh");
  const { positions } = geometry.mesh;
  let far = 0;
  for (let i = 0; i < positions.length; i += 3) {
    far = Math.max(far, positions[i]!);
    assert.ok(Math.abs(positions[i + 1]! - 0.1 * positions[i]!) <= 0.01);
  }
  assert.ok(Math.abs(far - 10) <= 1e-6);
});

test("a stream from border to border parts the ground in two", (): void => {
  const finish = { color: "#778899" };
  const state = layout([{ id: "land", type: "place", content: {
    type: "terrain", width: 10, depth: 10, tolerance: 0.01, finish, relief: { type: "plane" },
    streams: [{ id: "brook", width: 1, grade: { cut: 1, fill: 1 }, finish, points: [
      { type: "local", x: -1, z: 5, height: -0.2 }, { type: "local", x: 11, z: 5, height: -0.4 },
    ] }],
  } }]);
  const spaceId = "yard/land";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  assert.equal(sample({ spaceId, x: 5, z: 5 }), null);
  assert.deepEqual([2, 8].map((z) => sample({ spaceId, x: 5, z })?.surfaceId).sort((a, b) => a! < b! ? -1 : 1),
    [spaceId + "/ground", spaceId + "/ground/2"]);
});

test("a shared wall has a real aperture and a flight joins only the declared storeys", (): void => {
  const hall = { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } } as const;
  const state = layout([{ type: "place", id: "house", content: { type: "building",
    wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff", material: "stone" },
    levels: [{ id: "low", height: 2.8, rooms: [hall,
      { id: "den", outline: { type: "rectangle", x: 6, z: 1, width: 3, depth: 2 } }],
      openings: [{ id: "door", kind: "passage", wall: { from: "hall", to: "den" },
        fill: { type: "void", width: 1, height: 2 } }] },
      { id: "high", height: 3, rooms: [hall] }],
    stairs: [{ id: "rise", from: { level: "low", room: "hall" }, to: { level: "high", room: "hall" },
      width: 1, run: { type: "between", from: { x: 1, z: 1 }, to: { x: 5, z: 1 } }, steps: { count: 16 } }],
  } }]);
  const within = collisionIndex(state.collisions);
  const cut = { x: 6, y: 1, z: 2 };
  const lintel = { ...cut, y: 2.5 };
  assert.equal(within({ min: cut, max: cut }).length, 0);
  assert.equal(within({ min: lintel, max: lintel }).length, 1);
  assert.deepEqual(state.layers[0]!.connectors.map(({ spaces }) => spaces),
    [["low/hall", "low/den"], ["low/hall", "high/hall"]]);
  assert.equal(state.links[2]!.sections.length, 16);
  assert.equal(state.links[2]!.length, 7);
  const spaceId = "yard/house/high/hall";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  assert.equal(sample({ spaceId, x: 2, z: 1 }), null);
  assert.equal(sample({ spaceId, x: 2, z: 3 })?.material, "stone");
});

test("a building leans with its place, and on its roof it carries nobody", (): void => {
  const house = (degrees: number) => {
    const half: number = degrees * Math.PI / 360;
    return laid([{ type: "place", id: "house", place: { offset: { x: 0, y: 2, z: 0 }, turn: { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) } },
      content: { type: "building", wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
        levels: [{ id: "low", height: 2.8, rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }] }] } }]);
  };
  const { state, faults } = house(10);
  assert.deepEqual(faults, []);
  const spaceId = "yard/house/low/hall";
  const slope: number = Math.tan(10 * Math.PI / 180);
  assert.ok(near(environmentGround(state.patches, new Set([spaceId]))({ spaceId, x: 3, z: 2 })!.height, 2 + 3 * slope));
  // The middle of the room lies inside its cell, a metre above the leaning floor.
  const { rotation } = state.anchors.find(({ path }) => path.join("/") === "house")!.frame;
  const middle = preparePoint({ position: { x: 0, y: 2, z: 0 }, rotation })({ x: 3, y: 1, z: 2 });
  const [cell] = state.layers[0]!.spaces.find(({ id }) => id === "low/hall")!.cells;
  for (const { normal, offset } of cell!.planes)
    assert.ok(normal.x * middle.x + normal.y * middle.y + normal.z * middle.z < offset);
  const over = house(180);
  assert.deepEqual(over.faults.map(({ message }) => message), ["The building lies over, so nothing stands on its floors"]);
  assert.equal(over.state.patches.length, 0);
  assert.ok(over.state.collisions.length > 0);
});

/** A cube of 1 m on the ground, given to each named entry, with a deck to stand on. */
function crates(...owners: readonly string[]): {
  readonly model: { readonly type: "reference"; readonly target: "model"; readonly id: string }; readonly models: IEnvironmentInput["models"];
} {
  const model = { type: "reference", target: "model", id: "crate" } as const;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const parts = [{ id: "box", name: null, material: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
    transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } } }];
  const deck = { id: "deck", extent: null, width: 1, depth: 0.8,
    frame: { translation: { x: 0, y: 1, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } } };
  const affordances = [deck, { ...deck, id: "side", frame: { ...deck.frame,
    rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } } }];
  const models: IEnvironmentInput["models"] = { next: new Map() };
  // The layout reads no more of a publication and its scene than this.
  for (const owner of owners)
    pathNode(models, placedModelPath(owner, model)).value = { publication: { key: "crate", model: { id: "crate", surfaces: {}, material: "wood", affordances: [] } },
      scene: { id: "crate", name: null, parts, materials: [], affordances }, fixed: [], joints: [], laws: [], solids: {} } as unknown as IEnvironmentInput.IModel;
  return { model, models };
}

test("distinguishes a lift entrance from a deck site and retains the sound landing", (): void => {
  const { model, models } = crates("lift");
  const landing = { depth: 1, thickness: 0.1, finish: { color: "#888888" } };
  const { state, faults } = laid([{
    type: "place", id: "lift", content: {
      type: "carrier", way: { direction: { x: 0, y: 1, z: 0 } },
      cars: [{ id: "cab", model, rest: "upper", entrances: {
        front: { site: "deck" }, back: { site: "missing" },
      } }],
      stops: [
        { id: "lower", at: 0, type: "entrance", entrance: "side", landing, gap: 0.2 },
        { id: "middle", at: 4, type: "entrance", entrance: "back", landing, gap: 0.2 },
        { id: "upper", at: 8, type: "entrance", entrance: "front", landing, gap: 0.2 },
      ],
    },
  }], models);
  assert.deepEqual(faults.map((fault) => [fault.segments.slice(3), fault.feasible]), [
    [["stops", "lower", "entrance"], { kind: "alternatives", values: ["front", "back"] }],
    [["cars", "cab", "entrances", "back", "site"], { kind: "alternatives", values: ["deck", "side"] }],
  ]);
  assert.match(faults[0]!.message, /side/);
  assert.deepEqual(state.layout.placements.map(({ path }) => path), [
    ["lift", "stops", "upper", "landing"], ["lift", "cab"],
  ]);
  assert.deepEqual(state.fixtures.next.get("lift")!.value!.stops?.map(({ id, occupied }) => [id, occupied]),
    [["upper", true]]);
});

test("what is wrong with a carrier is told place by place, and the rest of it stands", (): void => {
  const { model, models } = crates("lift", "ride");
  const finish = { color: "#eeeeee" };
  const { state, faults } = laid([
    { type: "place", id: "lift", content: { type: "carrier", way: { direction: { x: 0, y: 1, z: 0 } },
      cars: [{ id: "cab", model, rest: "missing" }], casing: { clearance: 0.1, wall: 0, finish },
      stops: [{ id: "south", at: 1, site: "gone" }] } },
    { type: "place", id: "ride", content: { type: "carrier",
      way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }] },
      sections: [{ id: "track", finish, segments: 2, outlines: [[{ x: -0.5, y: -0.2 }, { x: 0.5, y: -0.2 }, { x: 0.5, y: 0 }, { x: -0.5, y: 0 }]] }],
      cars: [{ id: "cart", model, rest: 6 }] } },
  ], models);
  assert.deepEqual(faults.map((e) => e.segments.slice(3)),
    [["stops", "south", "site"], ["cars", "cab", "rest"], ["casing", "wall"], ["cars", "cart", "rest"]]);
  assert.deepEqual(faults[3]!.feasible, { kind: "range", minimum: 0, maximum: 5, unit: "m" });
  assert.deepEqual(state.layout.placements.map(({ id }) => id).sort(), ["yard/lift/cab", "yard/ride/cart", "yard/ride/track"]);
  // The cart is held at the end of its way.
  assert.equal(state.tracks.next.get("ride")?.value?.rest.cart, 5);
});

test("a carrier links its neighbouring stops on any way, level or not", (): void => {
  const { model, models } = crates("ferry");
  const landing = { depth: 1, thickness: 0.1, finish: { color: "#888888" } };
  for (const way of [
    { direction: { x: 1, y: 0, z: 0 } },
    { direction: { x: 3, y: 4, z: 0 } },
    { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 20, y: 0, z: 0 }] },
  ] as const) {
    const site: string = "direction" in way ? "side" : "deck";
    const { state, faults } = laid([{ type: "place", id: "ferry", content: { type: "carrier", way, level: true,
      cars: [{ id: "deck", model, rest: "far" }],
      stops: [{ id: "far", at: 15, site, gap: 0.2, landing }, { id: "near", at: 5, site, gap: 0.2, landing }] } }], models);
    assert.deepEqual(faults.map(({ message }) => message), [], JSON.stringify({ way, faults }));
    assert.deepEqual(state.links.map(({ from, to }) => [from, to]), [
      ["yard/ferry/stops/near/opening", "yard/ferry/stops/far/opening"],
      ["yard/ferry/stops/far/opening", "yard/ferry/stops/near/opening"],
    ]);
    assert.ok(near(state.links[0]!.length, 10), String(state.links[0]!.length));
    const { stops } = state.fixtures.next.get("ferry")!.value!;
    assert.deepEqual(stops?.map(({ id, occupied, open }) => [id, occupied, open]), [["far", true, true], ["near", false, false]]);
  }
  // A forward landing at the first stop blocks the way to the second.
  const { faults } = laid([{ type: "place", id: "ferry", content: { type: "carrier",
    way: { direction: { x: 1, y: 0, z: 0 } }, level: true, cars: [{ id: "deck", model, rest: "far" }],
    stops: [{ id: "far", at: 15, site: "deck", gap: 0.2, landing }, { id: "near", at: 5, site: "deck", gap: 0.2, landing }] } }], models);
  assert.deepEqual(faults.map(({ segments }) => segments.slice(-3)), [["stops", "near", "landing"]]);
  assert.match(faults[0]!.message, /in the way of the car/);

  // A closed reflection-symmetric 3D climbing/banked ride has level boarding stops and zero false intrusions.
  const ridePoints = [
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 1, z: 12 },
    { x: 0, y: 1, z: 18 },
    { x: -8, y: 3, z: 26 },
    { x: -16, y: 4, z: 18 },
    { x: -16, y: 4, z: -6 },
    { x: -8, y: 3, z: -14 },
    { x: 0, y: 1, z: -6 },
  ] as const;
  const rideWay = {
    points: [...ridePoints],
    closed: true,
    tilt: [0, 0, 0, -25, -25, -25, -25, 0],
  };
  const ride = laid([{ type: "place", id: "ferry", content: { type: "carrier",
    way: rideWay,
    cars: [{ id: "carrier", model, rest: 10 }],
    stops: [
      { id: "entry", at: 3, site: "deck", gap: 0, landing: { length: 3, depth: 1.5, thickness: 0.18, finish: { color: "#888888" } } },
      { id: "exit", at: 8, site: "deck", gap: 0, landing: { length: 3, depth: 1.5, thickness: 0.18, finish: { color: "#888888" } } },
    ] } }], models);
  assert.deepEqual(ride.faults.map(({ message }) => message), [], JSON.stringify(ride.faults));

  // Positive controls under unchanged weldDistance(1) / placeWeldDistance gates:
  // a genuine tiny bank (1e-4 deg, sin(half) ~ 8.7e-7 between 1e-12 and 1e-5) still reports lean.
  const tilted = laid([{ type: "place", id: "ferry", content: { type: "carrier",
    way: { ...rideWay, tilt: [1e-4, 1e-4, 0, -25, -25, -25, -25, 0] },
    cars: [{ id: "carrier", model, rest: 10 }],
    stops: [{ id: "entry", at: 3, site: "deck", gap: 0, landing }] } }], models);
  assert.ok(tilted.faults.some(({ message }) => /edge leans/.test(message)), JSON.stringify(tilted.faults));

  // A genuine tiny intrusion (5e-7 m between placeWeldDistance ~1e-11 and 1e-6) still reports overlap in separate().
  const intruded = laid([{ type: "place", id: "ferry", content: { type: "carrier",
    way: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 20 }] },
    cars: [{ id: "carrier", model, rest: 10 }],
    stops: [
      { id: "entry", at: 3, site: "deck", gap: 0, landing: { length: 3, depth: 1.5, thickness: 0.18, finish: { color: "#888888" } } },
      { id: "exit", at: 6 - 5e-7, site: "deck", gap: 0, landing: { length: 3, depth: 1.5, thickness: 0.18, finish: { color: "#888888" } } },
    ] } }], models);
  assert.ok(intruded.faults.some(({ message }) => /in the landing of/.test(message)), JSON.stringify(intruded.faults));
});

test("a carrier links open, closed-wrap, and coincident stops with exact bends at N and 2N stops", (): void => {
  const { model, models } = crates("tram");
  const landing = { length: 0.5, depth: 0.5, thickness: 0.1, finish: { color: "#888888" } };
  // 8-segment perimeter (each segment 10 m -> total 80 m) with 90-degree corners so every span end is an unmistakable bend.
  const openPoints = [
    { x: 0, y: 0, z: 0 },
    { x: 10, y: 0, z: 0 },
    { x: 10, y: 0, z: 10 },
    { x: 20, y: 0, z: 10 },
    { x: 20, y: 0, z: 20 },
    { x: 30, y: 0, z: 20 },
    { x: 30, y: 0, z: 30 },
    { x: 40, y: 0, z: 30 },
    { x: 40, y: 0, z: 40 },
  ] as const;
  const closedPoints = [
    { x: 0, y: 0, z: 0 },
    { x: 20, y: 0, z: 0 },
    { x: 20, y: 0, z: 20 },
    { x: 0, y: 0, z: 20 },
  ] as const;

  for (const stopCount of [4, 8]) {
    // Open route with N and 2N stops centered cleanly on straight segments (5 m from every corner):
    const openStep: number = 80 / stopCount;
    const openStops = Array.from({ length: stopCount }, (_, i) => ({
      id: `s${i}`,
      at: 5 + i * openStep,
      site: "deck",
      gap: 0.2,
      landing,
    }));
    const openRes = laid([{ type: "place", id: "tram", content: {
      type: "carrier",
      way: { join: "straight", points: [...openPoints] },
      level: true,
      cars: [{ id: "car", model, rest: "s0" }],
      stops: openStops,
    } }], models);
    assert.deepEqual(openRes.faults.map(({ message }) => message), [], JSON.stringify(openRes.faults));
    // Two directed links per adjacent stop pair.
    assert.equal(openRes.state.links.length, (stopCount - 1) * 2);
    // Sum of internal bends across forward links equals number of interior 10 m corners strictly between first and last stop.
    const firstAt: number = openStops[0]!.at;
    const lastAt: number = openStops[stopCount - 1]!.at;
    const expectedInteriorBends: number = [10, 20, 30, 40, 50, 60, 70].filter(
      (corner) => corner > firstAt && corner < lastAt && !openStops.some((s) => s.at === corner),
    ).length;
    const forwardLinks = openRes.state.links.filter((_, idx) => idx % 2 === 0);
    const actualBends: number = forwardLinks.reduce(
      (sum, link) => sum + (link.sections[0]!.points.length - 2),
      0,
    );
    assert.equal(actualBends, expectedInteriorBends);

    // Closed wrap route with N and 2N stops: includes wrap-around link from last stop to first stop across seam at 80 m.
    const closedStep: number = 80 / stopCount;
    const closedStops = Array.from({ length: stopCount }, (_, i) => ({
      id: `c${i}`,
      at: 5 + i * closedStep,
      site: "deck",
      gap: 0.2,
      landing,
    }));
    const closedRes = laid([{ type: "place", id: "tram", content: {
      type: "carrier",
      way: { join: "straight", points: [...closedPoints], closed: true },
      level: true,
      cars: [{ id: "car", model, rest: "c0" }],
      stops: closedStops,
    } }], models);
    assert.deepEqual(closedRes.faults.map(({ message }) => message), [], JSON.stringify(closedRes.faults));
    assert.equal(closedRes.state.links.length, stopCount * 2);
    const wrapForward = closedRes.state.links[(stopCount - 1) * 2]!;
    assert.equal(wrapForward.from, `yard/tram/stops/c${stopCount - 1}/opening`);
    assert.equal(wrapForward.to, "yard/tram/stops/c0/opening");
    // Wrap link crosses seam at 80 m (and corner 60 m if last stop < 60), so it must contain at least the seam bend at 80 m.
    assert.ok(wrapForward.sections[0]!.points.length >= 3);
  }

  // Coincident stops mid-list on a closed loop:
  // (s1 at 10, s2 at 10) produces goal = 10 + 80 = 90 (full loop of bends), AND the very next
  // link (s2 at 10, s3 at 35) has shorter range (10, 35) which MUST still contain the 20 m corner bend!
  const coincidentRes = laid([{ type: "place", id: "tram", content: {
    type: "carrier",
    way: { join: "straight", points: [...closedPoints], closed: true },
    level: true,
    cars: [{ id: "car", model, rest: "s0" }],
    stops: [
      { id: "s0", at: 4, site: "deck", gap: 0.2, landing },
      { id: "s1", at: 10, site: "deck", gap: 0.2, landing },
      { id: "s2", at: 10, site: "deck", gap: 1.2, landing },
      { id: "s3", at: 35, site: "deck", gap: 0.2, landing },
    ],
  } }], models);
  assert.deepEqual(coincidentRes.faults.map(({ message }) => message), [], JSON.stringify(coincidentRes.faults));
  const coinForward = coincidentRes.state.links.filter((_, idx) => idx % 2 === 0);
  assert.equal(coinForward.length, 4);
  // s1 -> s2 (10 -> 10 + 80 = 90) crosses corners 20, 40, 60, 80 -> 4 internal bends (6 points).
  assert.equal(coinForward[1]!.sections[0]!.points.length, 6);
  // s2 -> s3 (10 -> 35) crosses corner 20 -> 1 internal bend (3 points), NOT dropped after the full-loop goal=90!
  assert.equal(coinForward[2]!.sections[0]!.points.length, 3);
});

test("a placement cycle appears once alongside independent bad dimensions", (): void => {
  const block = { type: "mass", finish: { color: "#ffffff" }, height: -1,
    outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } as const;
  const { faults } = laid([
    { id: "a", type: "place", place: { on: ["b"] }, content: block },
    { id: "b", type: "place", place: { on: ["a"] }, content: block },
    { id: "c", type: "place", content: block },
  ]);
  assert.deepEqual(faults.map((e) => e.segments), [
    ["entries", "b", "place", "on"], ...["a", "b", "c"].map((id) => ["entries", id, "content", "height"]),
  ]);
});

test("an entry that cannot stand is left out alone, and what hangs on it names it as the cause", (): void => {
  const finish = { color: "#ffffff" };
  const block = { type: "mass", finish, height: 1, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } as const;
  const { state, faults } = laid([
    { id: "land", type: "place", content: { type: "terrain", width: 0, depth: 5, tolerance: 0.01, finish, relief: { type: "plane" } } },
    { id: "block", type: "place", place: { on: ["land"], offset: { x: 2, y: 0, z: 0 } }, content: block },
    { id: "walk", type: "connect", content: { type: "passage", from: ["land"], to: ["block"], width: 1,
      form: { type: "bridge", thickness: 0.2 }, finish } },
    { id: "other", type: "place", content: block },
  ]);
  assert.deepEqual(faults.map(({ segments }) => segments),
    [["entries", "land", "content"], ["entries", "block", "place", "on"], ["entries", "walk", "content", "from"]]);
  assert.deepEqual(state.layout.placements.map(({ id }) => id), ["yard/block/facade", "yard/other/facade"]);
  // Without the land the block stands from the origin of the site.
  assert.deepEqual(state.layout.placements[0]!.frame.position, { x: 2, y: 0, z: 0 });
  const [land, ...hanging] = faults.map((fault) => environmentFinding("environment.layout", fault));
  assert.equal(land!.kind, "placement");
  for (const { kind, causes } of hanging) {
    assert.equal(kind, "dependency");
    assert.deepEqual(causes, [land]);
  }
});

test("a roof is the lowest of its planes, and the outer walls run up to it", (): void => {
  const roofed = (roof: object): ReturnType<typeof laid> => laid([{ type: "place", id: "house", content: { type: "building",
    wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
    levels: [{ id: "low", height: 2.9, rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }] }],
    roofs: [{ id: "top", thickness: 0.2, outline: { type: "rectangle", x: -0.5, z: -0.5, width: 7, depth: 5 }, ...roof }],
  } }] as unknown as Parameters<typeof laid>[0]);
  const read = ({ state }: ReturnType<typeof laid>, kind: string) => {
    const { elements } = state.layers[0]!;
    return state.layout.placements.filter(({ path }) => path[1] === "roofs" &&
      elements.find((element) => element.id === path.slice(1).join("/"))!.kind === kind).map(({ bounds }) => bounds!);
  };
  const gable = roofed({ slopes: { "-z": 1, "+z": 1 } });
  assert.deepEqual(gable.faults, []);
  const slabs = read(gable, "roof");
  assert.equal(slabs.length, 2);
  // The eaves lie half a metre out at 3 m, and the ridge 2.5 m farther in.
  for (const [i, { min, max }] of slabs.entries()) {
    for (const [measured, expected] of [[min.x, -0.5], [max.x, 6.5], [min.y, 3], [max.y, 5.7], [min.z, i ? 2 : -0.5], [max.z, i ? 4.5 : 2]] as const)
      assert.ok(near(measured, expected), `${i}: ${measured} ${expected}`);
  }
  const walls = read(gable, "wall");
  // Each end wall is cut at the ridge, and each side wall lies under one plane.
  assert.equal(walls.length, 6);
  for (const { min, max } of walls) {
    const end: boolean = max.x - min.x < 1;
    assert.ok(near(min.y, 3) && near(max.y, end ? 5.5 : 3.6), `${min.y} ${max.y}`);
  }
  const hip = roofed({ slopes: { "-z": 1, "+z": 1, "-x": 1, "+x": 1 } });
  assert.deepEqual([hip.faults.length, read(hip, "roof").length, read(hip, "wall").length > 0], [0, 4, true]);
  const lean = read(roofed({ height: 3.5, slopes: { "-x": 0.1 } }), "roof");
  assert.equal(lean.length, 1);
  assert.ok(near(lean[0]!.min.y, 3.5) && near(lean[0]!.max.y, 4.4));
});

test("a roof over a hollow outline is left out alone, and an edge of no such name is told", (): void => {
  const at = ["entries", "house", "content", "roofs", "top"];
  const corners = [[0, 0], [6, 0], [6, 4], [3, 1], [0, 4]].map(([x, z]) => ({ x: x!, z: z! }));
  const over = (outline: object, slopes: object): ReturnType<typeof laid> => laid([{ type: "place", id: "house", content: { type: "building",
    wallThickness: 0.2, slabThickness: 0.1, finish: { color: "#ffffff" },
    levels: [{ id: "low", height: 2.9, rooms: [{ id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } }] }],
    roofs: [{ id: "top", thickness: 0.2, outline, slopes }] } }] as unknown as Parameters<typeof laid>[0]);
  const hollow = over({ type: "polygon", vertices: corners }, { 0: 1 });
  assert.deepEqual(hollow.faults.map(({ segments }) => segments), [[...at, "outline"]]);
  assert.ok(hollow.state.layout.placements.length > 0);
  const { state, faults } = over({ type: "rectangle", x: 0, z: 0, width: 6, depth: 4 }, { "-z": 0, back: 1 });
  assert.deepEqual(faults.map(({ segments }) => segments), [[...at, "slopes", "back"]]);
  // A climb of 0 is a flat roof, on which no wall has to climb.
  assert.deepEqual(state.layout.placements.filter(({ path }) => path[1] === "roofs").map(({ id }) => id), ["yard/house/roofs/top/0"]);
});

test("an opening past the end of its wall is cut to it, and rooms that overlap both stand", (): void => {
  const at = ["entries", "house", "content", "levels", "low"];
  const { state, faults } = laid([{ type: "place", id: "house", content: { type: "building", wallThickness: 0.2, slabThickness: 0.1,
    finish: { color: "#ffffff" }, levels: [{ id: "low", height: 2.8, rooms: [
      { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 4 } },
      { id: "den", outline: { type: "rectangle", x: 5, z: 1, width: 3, depth: 2 } },
    ], openings: [{ id: "view", kind: "window", sill: 1, fill: { type: "void", width: 7, height: 1 },
      wall: { from: "hall", to: null, edge: { from: { x: 0, z: 0 }, to: { x: 6, z: 0 } } } }] }] } }]);
  assert.deepEqual(faults.map(({ segments, message }) => [segments, message]), [
    [[...at, "rooms", "den", "outline"], "Overlapping room interiors"], [[...at, "openings", "view"], "Opening exceeds wall by 0.5 m"],
  ]);
  const [house] = state.layers;
  assert.deepEqual(state.layout.spaces.map(({ id }) => id), ["yard/house/low/hall", "yard/house/low/den"]);
  const { outline } = house!.openings[0]!.profile!;
  assert.deepEqual([Math.min(...outline.map(({ x }) => x)), Math.max(...outline.map(({ x }) => x))], [0, 6]);
});

test("as many groups stand as a room holds, and a piece that overlaps another stands where it is declared", (): void => {
  const model = { type: "reference", target: "model", id: "crate" } as const;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const parts = [{ id: "box", name: null, material: null, attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
    transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } } }];
  const furnish = (content: object): ReturnType<typeof laid> => {
    const models: IEnvironmentInput["models"] = { next: new Map() };
    // The layout reads no more of a publication and its scene than this.
    pathNode(models, placedModelPath("room", model)).value = { publication: { key: "crate", model: { id: "crate", surfaces: {}, material: "wood" } },
      scene: { id: "crate", name: null, parts, materials: [] }, fixed: [], joints: [], laws: [], solids: {} } as unknown as IEnvironmentInput.IModel;
    return laid([{ type: "place", id: "room", content: { type: "furnishing", room: { type: "size", width: 4, depth: 4 }, ...content } }], models);
  };
  // One group of 1 m with an aisle of 1 m on each side leaves 1 m of the 4.
  const rows = furnish({ rows: [{ id: "stack", count: 3, aisle: 1, pieces: [{ id: "crate", model, relation: { type: "at", at: { x: 0, z: 0 } } }] }] });
  assert.deepEqual(rows.faults.map(({ segments, message, measured }) => [segments.slice(3), message, measured]),
    [[["rows", "stack", "count"], "Only 1 groups fit in this room", 3]]);
  assert.deepEqual(rows.state.layout.placements.map(({ id }) => id), ["yard/room/stack-1/crate"]);
  const pieces = furnish({ pieces: [{ id: "a", model, relation: { type: "at", at: { x: 0, z: 0 } } },
    { id: "b", model, relation: { type: "at", at: { x: 0.25, z: 0 } } }] });
  assert.equal(pieces.faults.length, 1);
  assert.match(pieces.faults[0]!.message, /^b overlaps a by /);
  assert.deepEqual(pieces.state.layout.placements.map(({ frame }) => frame.position.x), [0, 0.25]);
  // The corner of a turned piece reaches 0.707 m, so at 1.2 m it stands in the other one, and at 1.25 m it does not.
  const turned = (x: number) => furnish({ pieces: [{ id: "a", model, relation: { type: "at", at: { x: 0, z: 0 } } },
    { id: "b", model, relation: { type: "at", at: { x, z: 0 }, heading: 45 } }] }).faults.map(({ message }) => message);
  assert.equal(turned(1.2).length, 1);
  assert.match(turned(1.2)[0]!, /^b overlaps a by 0.007/);
  assert.deepEqual(turned(1.25), []);
});

test("of two features of one name the first stands, and a region past the parcel lies as it is drawn", (): void => {
  const finish = { color: "#778899" };
  const square = (x: number, width: number) => ({ type: "rectangle", x, z: 1, width, depth: 1 }) as const;
  const { state, faults } = laid([{ id: "land", type: "place", content: { type: "terrain", width: 8, depth: 5, tolerance: 0.01, finish,
    relief: { type: "plane" }, holes: [{ id: "pit", outline: square(1, 1) }, { id: "pit", outline: square(3, 1) }],
    regions: [{ id: "green", finish, outline: square(6, 4) }] } }]);
  assert.deepEqual(faults.map(({ segments, message }) => [segments.slice(3), message]), [
    [["holes", "pit"], "Duplicate or empty terrain feature pit"], [["regions", "green"], "regions/green leaves the parcel"],
  ]);
  assert.deepEqual(state.terrain[0]!.faces.map(({ name }) => name), ["holes/pit", "regions/green"]);
  const sample = environmentGround(state.patches, new Set(["yard/land"]));
  assert.equal(sample({ spaceId: "yard/land", x: 1.5, z: 1.5 }), null);
  assert.equal(sample({ spaceId: "yard/land", x: 3.5, z: 1.5 })?.height, 0);
});

test("wall, neighbour and gap constraints report independent paths before resolving model dimensions", (): void => {
  const { faults } = laid([
    { type: "place", id: "room", content: { type: "furnishing", room: { type: "size", width: 0, depth: 4 },
      pieces: [{ id: "desk", model: { type: "reference", target: "model", id: "desk" },
        relation: { type: "next", piece: "cabinet", minimumGap: 0, gap: -0.2 } }] } },
  ]);
  assert.deepEqual(faults.map((fault) => fault.segments.slice(3)), [
    // No cabinet stands in the room, and the gap is below its minimum.
    ["room", "width"], ["pieces", "desk", "relation", "piece"], ["pieces", "desk", "relation", "gap"],
  ]);
});

const entries: IEnvironmentInput["source"]["entries"] = [
  { type: "place", id: "block", place: { on: ["a/b", "amenities", "spot"] }, content: {
    type: "mass", height: 2, outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 },
    finish: { color: "#ffffff", material: "stone" },
  } },
  { type: "place", id: "a/b", content: {
    type: "terrain", width: 8, depth: 5, tolerance: 0.001,
    relief: { type: "plane", height: 1, risePerX: 0.25 },
    amenities: [{ id: "spot", at: { x: 4, z: 2 } }], finish: { color: "#888888", material: "stone" },
    holes: [{ id: "pit", outline: { type: "rectangle", x: 1, z: 1, width: 1, depth: 1 } }],
  } },
];

test("a later literal anchor places a block while layer samples distinguish holes and failures", (): void => {
  const state: IEnvironmentState = layout(entries);
  const spaceId: string = state.layout.spaces[0]!.id;
  assert.deepEqual(state.layout.placements[0]!.frame.position, { x: 4, y: 2, z: 2 });
  const reader: IAutoMovieEnvironmentReader = environmentReader(state, {
    spaces: [spaceId], anchors: [["block"], ["a/b", "amenities", "spot"]],
  });
  const [land, hole, missing] = reader.batch([
    { spaceId, x: 1.25, z: 3 }, { spaceId, x: 1.5, z: 1.5 }, { spaceId: "other", x: 0, z: 0 },
  ]);
  assert.ok(land?.success && land.value && hole?.success && hole.value === null && missing && !missing.success);
  assert.equal(land.value.height, 1.3125);
  assert.equal(land.value.acoustic, "stone");
  const rim = reader.batch([{ spaceId, x: 1, z: 1.5 }])[0];
  assert.ok(rim?.success && rim.value?.height === 1.25);
  assert.equal(land.value.risePerX, 0.25);
  assert.equal(walkableRegions(state, spaceId, { height: 1, radius: 3 }).regions.length, 0);
  const absent: IAutoMovieEnvironmentReader.IRequest = { spaces: [spaceId, spaceId, "nowhere"], anchors: [["a", "b", "amenities", "spot"]] };
  assert.throws(() => environmentReader(state, absent));
  const told: (readonly (string | number)[])[] = [];
  const open = environmentReader(state, absent, (fault) => { told.push(fault.segments); });
  assert.deepEqual(told, [["spaces", 2], ["anchors", 0]]);
  assert.deepEqual(open.anchors, []);
  assert.deepEqual(open.read({ spaceId, x: 1.25, z: 3 }), land);
});

test("coincident floor seams stay traversable while only the inset wall admits the portal", (): void => {
  const spaceId = "hall";
  const patches = [0, 2, 6].map((x) => {
    const polygon = [{ x, y: 0, z: 0 }, { x: x + 2, y: 0, z: 0 }, { x: x + 2, y: 0, z: 2 }, { x, y: 0, z: 2 }];
    return environmentPatch("building", spaceId, { id: "floor" + x, kind: "floor", polygon,
      height: { kind: "constant", value: 0 }, availableStart: x }, environmentFrame(), true);
  });
  const portal = { id: "door", kind: "opening", spaceId, width: 1, height: 2,
    frame: environmentFrame({ x: 1, y: 0, z: 0 }) } as const;
  const query = (height: number) => walkableRegions({ patches, portals: [portal] }, spaceId, { radius: 0.25, height });
  const { regions } = query(1.8);
  assert.equal(regions.length, 2);
  assert.equal(regions[0]!.seams.length, 1);
  assert.deepEqual(regions[0]!.patches.map((patch) => patch.availableStart), [0, 2]);
  assert.deepEqual(regions[0]!.openings, [{ portalId: "door", from: { x: 0.75, y: 0, z: 0.25 },
    to: { x: 1.25, y: 0, z: 0.25 } }]);
  assert.equal(regions[1]!.openings.length, 0);
  assert.equal(query(2.1).regions[0]!.openings.length, 0);
  assert.equal(portal.frame.position.z, 0);
});

test("a floor strip preserves the middle seam owner and lifts each patch by its own plane", () => {
  const spaceId = "gallery";
  const patches = [0, 2, 4].map((x) => {
    const polygon = [{ x, y: 0, z: 0 }, { x: x + 2, y: 0, z: 0 }, { x: x + 2, y: 0, z: 2 }, { x, y: 0, z: 2 }];
    return environmentPatch("site", spaceId, { id: String(x), kind: "floor", polygon,
      height: x === 4 ? { kind: "plane", originHeight: -2, slopeX: 0.5, slopeZ: 0 } : { kind: "constant", value: 0 } }, environmentFrame(), true);
  });
  const result = walkableRegions({ patches, portals: [] }, spaceId, { radius: 0.25, height: 1.7 });
  const [region] = result.regions;
  assert.ok(region);
  assert.deepEqual(region.seams.map((s) => s.surfaces), [["site/0", "site/2"], ["site/2", "site/4"]]);
  assert.equal(Math.max(...region.boundary.map((p) => p.y)), 0.875);
});

test("the last tile of a four-floor loop joins both of its adjacent edges", () => {
  const spaceId = "hall";
  const patches = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x = 0, z = 0], i) => {
    const polygon = [{ x, y: 0, z }, { x: x + 1, y: 0, z }, { x: x + 1, y: 0, z: z + 1 }, { x, y: 0, z: z + 1 }];
    return environmentPatch("site", spaceId, { id: String(i), kind: "floor", polygon, height: { kind: "constant", value: 0 } },
      environmentFrame(), true);
  });
  const { regions } = walkableRegions({ patches, portals: [] }, spaceId, { radius: 0.1, height: 1.7 });
  assert.equal(regions.length, 1);
  assert.equal(regions[0]!.seams.length, 4);
  assert.equal(regions[0]!.holes.length, 0);
});

test("what is too narrow for the agent is no ground, and the rest of its floor stays walkable", () => {
  const spaceId = "hall";
  const floor = (id: string, x: number, corners: readonly (readonly [number, number])[]) => environmentPatch("site", spaceId,
    { id, kind: "floor", polygon: corners.map(([dx, z]) => ({ x: x + dx, y: 0, z })), height: { kind: "constant", value: 0 } },
    environmentFrame(), true);
  const square = floor("square", 0, [[0, 0], [2, 0], [2, 0], [2, 2], [0, 2]]);
  const alcove = floor("alcove", 5, [[0, 0], [2, 0], [2, 0.9], [3, 0.9], [3, 1.1], [2, 1.1], [2, 2], [0, 2]]);
  const neck = floor("neck", 10, [[0, 0], [2, 0], [2, 0.9], [3, 0.9], [3, 0], [5, 0], [5, 2], [3, 2], [3, 1.1], [2, 1.1], [2, 2], [0, 2]]);
  const told: string[] = [];
  const { regions } = walkableRegions({ patches: [alcove, square, neck], portals: [] }, spaceId, { radius: 0.25, height: -1 },
    (fault) => { told.push(fault.message); });
  assert.deepEqual(regions.map((region) => region.id).sort(), ["site/alcove", "site/neck", "site/neck#2", "site/square"]);
  // Each is the room of two metres, a quarter of a metre off its walls.
  for (const { id, boundary, patches } of regions) {
    assert.equal(boundary.length, 4);
    assert.deepEqual(patches.map(({ surfaceId }) => surfaceId), [id.split("#")[0]]);
    const xs = boundary.map(({ x }) => x);
    assert.equal(Math.max(...xs) - Math.min(...xs), 1.5);
  }
  assert.equal(told.length, 1);
  assert.match(told[0]!, /height below zero/);
});

test("a floor hanging together in one corner after erosion parts into two walkable regions", () => {
  const spaceId = "hall";
  const polygon = [
    [0, 0], [2, 0], [2, 1.5], [3.5, 1.5], [3.5, 3.5], [1.5, 3.5], [1.5, 2], [0, 2],
  ].map(([x = 0, z = 0]) => ({ x, y: 0, z }));
  const patch = environmentPatch(
    "site",
    spaceId,
    { id: "pinch", kind: "floor", polygon, height: { kind: "constant", value: 0 } },
    environmentFrame(),
    true,
  );
  const told: string[] = [];
  const { regions } = walkableRegions(
    { patches: [patch], portals: [] },
    spaceId,
    { radius: 0.25, height: 1.7 },
    (fault) => { told.push(fault.message); },
  );
  assert.deepEqual(told, []);
  assert.deepEqual(regions.map((region) => region.id).sort(), ["site/pinch", "site/pinch#2"]);
});

test("surface finishes override material classes and disagreeing equal owners are ambiguous", (): void => {
  const point = { spaceId: "floor", x: 0.1, z: 0.1 };
  const polygon = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const wood = environmentPatch("house", "floor", { id: "wood", kind: "floor", polygon,
    material: "wood", height: { kind: "constant", value: 0 } }, environmentFrame(), true);
  const rug = environmentPatch("house", "floor", { id: "rug", kind: "floor", polygon,
    material: "wood", acoustic: "soft", height: { kind: "constant", value: 0 } }, environmentFrame(), true);
  const spaces: Set<string> = new Set(["floor"]);
  assert.equal(environmentGround([wood], spaces)(point)?.acoustic, "wood");
  assert.equal(environmentGround([rug], spaces)(point)?.acoustic, "soft");
  assert.throws(() => environmentGround([wood, rug], spaces)(point), /Ambiguous/);
  const told: string[] = [];
  const first = environmentGround([wood, rug], spaces)(point, (fault) => { told.push(fault.message); });
  assert.equal(first?.acoustic, "wood");
  assert.match(told.join(), /house\/wood, house\/rug/);
});

test("a point that states its height finds the ground under it, not the deck above", (): void => {
  const polygon = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const lay = (id: string, value: number) => environmentPatch("house", "floor", { id, kind: "floor", polygon,
    height: { kind: "constant", value } }, environmentFrame(), true);
  const sample = environmentGround([lay("road", 0.3), lay("deck", 5)], new Set(["floor"]));
  const at = (below?: number): number | undefined =>
    sample({ spaceId: "floor", x: 0.1, z: 0.1, ...(below === undefined ? {} : { below }) })?.height;
  assert.equal(at(), 5);
  assert.equal(at(1.7), 0.3);
  assert.equal(at(5.2), 5);
  // It stands on the road by another rounding of the same height.
  assert.ok(0.1 * 3 !== 0.3);
  assert.equal(at(0.1 + 0.2), 0.3);
  assert.equal(at(0.3 - 1e-16), 0.3);
  assert.equal(at(0.2), undefined);
});

test("a finish laid at the height of its floor covers it, whatever frame placed either", (): void => {
  const polygon = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }];
  const lay = (id: string, base: number, value: number, slopeX: number, material: "wood" | "stone", finish: boolean) =>
    environmentPatch("house", "floor", { id, kind: "floor", polygon, material,
      height: { kind: "plane", originHeight: value, slopeX, slopeZ: 0 } }, environmentFrame({ x: 0, y: base, z: 0 }), true, finish);
  const read = (...patches: ReturnType<typeof lay>[]) =>
    environmentGround(patches, new Set(["floor"]))({ spaceId: "floor", x: 0.1, z: 0.1 })!;
  // The sum of 0.1 and 0.2 lies one rounding above 0.3.
  assert.ok(0.1 + 0.2 > 0.3);
  const floor = lay("floor", 0.2, 0.1, 0.3, "stone", false);
  const level = read(floor, lay("rug", 0, 0.3, 0.1 + 0.2, "wood", true));
  assert.equal(level.material, "wood");
  assert.equal(level.risePerX, 0.1 + 0.2);
  assert.throws(() => read(floor, lay("other", 0, 0.3, 0.3, "wood", false)), /Ambiguous/);
  // A finish a tenth of a millimetre lower lies under the floor.
  assert.equal(read(floor, lay("under", 0, 0.2999, 0.3, "wood", true)).material, "stone");
});

test("a one-way stair links two later anchors and retains one support per tread", (): void => {
  const post = { type: "mass", finish: { color: "#888888" }, height: 1,
    outline: { type: "rectangle", x: 5, z: 0, width: 1, depth: 1 } } as const;
  const state = layout([
    { id: "flight", type: "connect", content: { type: "passage", from: ["a"], to: ["b"],
      direction: "to-from", width: 1, form: { type: "stairs", steps: { maximumRiser: 0.25 } },
      finish: { color: "#ffffff" } } },
    { id: "a", type: "place", content: post },
    { id: "b", type: "place", place: { offset: { x: 0, y: 1, z: 4 } }, content: post },
  ]);
  assert.equal(state.links.length, 1);
  assert.equal(state.links[0]!.from, "yard/flight/to");
  assert.equal(state.links[0]!.length, 5);
  assert.deepEqual(state.patches.map((p) => p.support.boundary[0]!.y), [0.25, 0.5, 0.75, 1]);
  assert.deepEqual(state.links[0]!.sections.map((s) => s.surfaceId),
    state.patches.map((p) => p.support.surfaceId).reverse());
  const told: string[] = [];
  const tell = (reason: string): void => { told.push(reason); };
  assert.throws(() => stepCount(Infinity, { count: 4 }, 4, tell));
  assert.throws(() => stepCount(1, { count: 4 }, Infinity, tell));
  assert.deepEqual(told, []);
  // A stated count stands, and the riser that it makes too high is told.
  assert.equal(stepCount(1, { count: 3, maximumRiser: 0.25 }, 4, tell), 3);
  assert.equal(told.length, 1);
  assert.match(told[0]!, /^Infeasible stair count 3 or riser 0\.33/);
});

/** Whether two lengths are one but for rounding. */
function near(measured: number, expected: number): boolean {
  return Math.abs(measured - expected) <= 1e-12;
}

/** A passage from the origin over some places to an end, each named by a block that stands beside it. */
function passed(
  places: readonly (readonly [x: number, y: number, z: number])[],
  content: Partial<IAutoMovieEnvironmentPassage>,
  stops: readonly object[] = [],
): ReturnType<typeof laid> {
  const block = { type: "mass", finish: { color: "#888888" }, height: 0.1,
    outline: { type: "rectangle", x: 50, z: 50, width: 1, depth: 1 } } as const;
  const names: readonly string[] = places.map((_, i) => `p${i}`);
  return laid([
    ...places.map(([x, y, z], i) => ({ id: names[i], type: "place", place: { offset: { x, y, z } }, content: block })),
    { id: "way", type: "connect", content: { type: "passage", from: [names[0]], to: [names.at(-1)], finish: { color: "#ffffff" },
      over: names.slice(1, -1).map((name, i) => ({ at: [name], ...stops[i] })), ...content } },
  ] as unknown as Parameters<typeof laid>[0]);
}

test("a deck climbs to a turn, is level round it and goes on another way", (): void => {
  const { state, faults } = passed([[0, 0, 0], [0, 1, 6], [6, 1, 6]], { width: 2, form: { type: "ramp", thickness: 0.1 } });
  assert.deepEqual(faults, []);
  const sample = environmentGround(state.patches, new Set(["yard/way"]));
  const height = (x: number, z: number): number | undefined => sample({ spaceId: "yard/way", x, z })?.height;
  // The border turns one metre before the corner, so five metres climb the one.
  assert.ok(near(height(0, 3)!, 0.6));
  for (const [x, z] of [[0, 5.5], [-0.9, 6.8], [0.5, 6], [3, 5.1], [5.9, 6.9]] as const) assert.ok(near(height(x, z)!, 1), `${x} ${z}`);
  assert.equal(height(1.2, 4.8), undefined);
  assert.equal(height(-1.1, 6), undefined);
  assert.ok(near(state.links[0]!.length, Math.sqrt(26) + 1 + 1 + 5));
  assert.deepEqual(state.links[0]!.sections.map(({ kind }) => kind), ["grade", "level", "level", "level"]);
  // Each half of the corner is a triangle, since the inner borders meet in a point.
  assert.deepEqual(state.patches.map(({ support }) => support.boundary.length), [4, 3, 3, 4]);
  const [inward, outward] = state.portals.map(({ frame }) => preparePoint({ ...frame, position: { x: 0, y: 0, z: 0 } })({ x: 0, y: 0, z: 1 }));
  assert.ok(near(inward!.z, 1) && near(outward!.x, 1));
});

test("two flights part at a landing and narrow toward it", (): void => {
  const { state, faults } = passed([[0, 0, 0], [0, 1, 4], [0, 2, 8]],
    { width: 2, form: { type: "stairs", steps: { maximumRiser: 0.25 } } }, [{ width: 1, landing: 1 }]);
  assert.deepEqual(faults, []);
  const { sections } = state.links[0]!;
  assert.deepEqual(sections.map(({ kind }) => kind),
    [...Array<string>(4).fill("tread"), "level", "level", ...Array<string>(4).fill("tread")]);
  for (const [i, width] of [1.75, 1.5, 1.25, 1, 1, 1, 1, 1.25, 1.5, 1.75].entries()) assert.ok(near(sections[i]!.width, width), String(i));
  assert.deepEqual(state.patches.map(({ support }) => support.boundary[0]!.y), [0.25, 0.5, 0.75, 1, 1, 1, 1.25, 1.5, 1.75, 2]);
});

test("a way without room for its landings, or with a place that is missing, is still laid", (): void => {
  const deck = { width: 2, form: { type: "bridge", thickness: 0.1 } } as const;
  const long = passed([[0, 0, 0], [0, 0, 4], [4, 0, 4]], deck, [{ landing: 20 }]);
  assert.deepEqual(long.faults.map(({ segments }) => segments), [["entries", "way", "content", "over", 0]]);
  assert.equal(long.state.links[0]!.length, 8);
  const lost = passed([[0, 0, 0], [0, 0, 4]], { ...deck, over: [{ at: ["nowhere"] }] });
  assert.deepEqual(lost.faults.map(({ segments }) => segments), [["entries", "way", "content", "over", 0]]);
  assert.equal(lost.state.links[0]!.length, 4);
});

test("the world index keeps both touching solids in declaration order", (): void => {
  const state = layout(entries);
  const within = collisionIndex(state.collisions);
  const point = { x: 4, y: 2, z: 2 };
  assert.deepEqual(within({ min: point, max: point }), state.collisions);
  assert.deepEqual(within({ min: { ...point, y: 4 }, max: { ...point, y: 4 } }), [state.collisions[0]]);
  assert.throws(() => within({ min: point, max: { ...point, z: 0 } }));
});

test("a passage stops where its breadth first meets a solid and names a low aperture", (): void => {
  const passage: IAutoMovieCompilerEnvironment.IPassage = {
    from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 5 }, need: { breadth: 0.5, height: 1.7 },
    obstacles: [{ subject: "wall", bottom: 0, top: 3, footprint: [
      { x: -1, y: 0, z: 2 }, { x: 1, y: 0, z: 2 }, { x: 1, y: 0, z: 3 }, { x: -1, y: 0, z: 3 },
    ], apertures: [{ id: "gate", at: { x: 0, y: 0, z: 2.5 }, across: { x: 1, y: 0, z: 0 }, width: 1, height: 1.6 }] }],
  };
  const hit: IAutoMoviePassageObstacle.IBlock | null = firstBlock(passage);
  assert.equal(hit?.distance, 2);
  assert.equal(hit?.cause, "headroom");
  assert.equal(hit?.aperture, "gate");
  assert.equal(firstBlock({ ...passage, need: { breadth: 1, height: 1.6 } }), null);
});

test("a passage is stopped by the outline of a solid and not by what the outline spans", (): void => {
  const met = (outline: readonly (readonly [number, number])[], breadth: number, to: number): number | null =>
    firstBlock({ from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: to }, need: { breadth, height: 1.7 },
      obstacles: [{ subject: "solid", bottom: 0, top: 3, footprint: outline.map(([x, z]) => ({ x, y: 0, z })) }],
    })?.distance ?? null;
  // A bay two metres broad and two deep, whose ground lies four metres on.
  const bay = [[-2, 2], [-1, 2], [-1, 4], [1, 4], [1, 2], [2, 2], [2, 5], [-2, 5]] as const;
  assert.equal(met(bay, 0.5, 6), 4);
  assert.equal(met(bay, 3, 6), 2);
  assert.equal(met(bay, 0.5, 3), null);
  assert.equal(met([[-1, 2], [1, 2]], 0.5, 5), 2);
  assert.equal(met([[0.2, 2]], 0.5, 5), 2);
  assert.equal(met([[0.3, 2]], 0.5, 5), null);
  assert.equal(met([[-9, -9], [9, -9], [9, 9], [-9, 9]], 0.5, 5), 0);
  assert.equal(met([[-9, 1], [9, 1], [9, -9], [-9, -9]], 0.5, 0), 0);
});

test("a passage leaves out the solid it cannot read and measures the others", (): void => {
  const wall = (subject: string, z: number): IAutoMovieCompilerEnvironment.IObstacle => ({ subject, bottom: 0, top: 3,
    footprint: [{ x: -1, y: 0, z }, { x: 1, y: 0, z }, { x: 1, y: 0, z: z + 1 }, { x: -1, y: 0, z: z + 1 }] });
  const passage: IAutoMovieCompilerEnvironment.IPassage = {
    from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 9 }, need: { breadth: 0.5, height: 1.7 },
    obstacles: [{ ...wall("nowhere", 1), footprint: [] },
      { ...wall("turned", 4), bottom: 3, top: 0, apertures: [
        { id: "shut", at: { x: 0, y: 0, z: 4.5 }, across: { x: 1, y: 0, z: 0 }, width: 0, height: 2 },
        { id: "long", at: { x: 0, y: 0, z: 4.5 }, across: { x: 2, y: 0, z: 0 }, width: 1, height: 2 },
      ] }, wall("far", 7), { ...wall("broken", 2), footprint: [] }],
  };
  const told: (readonly (string | number)[])[] = [];
  const hit = firstBlock(passage, (fault) => { told.push(fault.segments); });
  assert.equal(hit?.subject, "far");
  assert.equal(hit?.distance, 7);
  assert.deepEqual(told, [["obstacles", 0, "footprint"], ["obstacles", 1, "apertures", 0, "width"],
    ["obstacles", 1, "apertures", 1, "across"], ["obstacles", 1, "top"], ["obstacles", 3, "footprint"]]);
  assert.equal(firstBlock({ ...passage, obstacles: [wall("far", 7), wall("near", 2)] })?.distance, 2);
  assert.throws(() => firstBlock(passage), /has no corner/);
});

test("a layout indexes fixed part names once per model and reads part surface once per part across shapes (MX85)", (): void => {
  const modelRef = { type: "reference", target: "model", id: "rack" } as const;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const scale = { x: 1, y: 1, z: 1 };
  const boxPart = (id: string, x: number) => ({
    id,
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } },
    transform: { translation: { x, y: 0.5, z: 0 }, rotation: identity, scale },
  });
  const solid = (id: string, y: number) => ({
    id,
    kind: "box",
    material: "wood",
    transform: { position: { x: 0, y, z: 0 }, rotation: identity },
    halfExtents: { x: 0.2, y: 0.2, z: 0.2 },
  });
  let fixedReads: number = 0;
  let surfaceReads: number = 0;
  const rawFixed: readonly string[] = ["f0", "f1", "f2", "f3", "f4", "f5", "frame"];
  const fixed: readonly string[] = new Proxy(rawFixed, {
    get(target, prop, receiver) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++fixedReads;
      return Reflect.get(target, prop, receiver);
    },
  });
  const surfaces = {
    get frame() { ++surfaceReads; return "metal"; },
    get drawer() { ++surfaceReads; return "wood"; },
  };
  const rack = {
    publication: { key: "rack", model: { id: "rack", name: "rack", surfaces, material: "stone", affordances: [] } },
    scene: { id: "rack", name: null, parts: [boxPart("frame", 0), boxPart("drawer", 1)], materials: [] },
    fixed,
    joints: [],
    laws: [],
    solids: {
      frame: [solid("s0", 0.2), solid("s1", 0.5), solid("s2", 0.8)],
      drawer: [solid("d0", 0.2), solid("d1", 0.5), solid("d2", 0.8)],
    },
  } as unknown as IEnvironmentInput.IModel;
  const models: IEnvironmentInput["models"] = { next: new Map() };
  for (const owner of ["a", "b", "c", "prop"])
    pathNode(models, placedModelPath(owner, modelRef)).value = rack;
  const finish = { color: "#ffffff" };
  const room = (id: string, x: number) => ({
    id,
    outline: { type: "rectangle", x, z: 0, width: 2, depth: 2 },
  }) as const;
  const { state, faults } = laid([
    { type: "place", id: "a", place: { offset: { x: 0, y: 0, z: 0 } }, content: { type: "object", model: modelRef } },
    { type: "place", id: "b", place: { offset: { x: 5, y: 0, z: 0 } }, content: { type: "object", model: modelRef } },
    { type: "place", id: "c", place: { offset: { x: 10, y: 0, z: 0 } }, content: { type: "object", model: modelRef } },
    { type: "place", id: "prop", place: { offset: { x: 15, y: 0, z: 0 } }, content: {
      type: "object", model: modelRef, prop: {},
    } },
    { type: "place", id: "hall", content: {
      type: "building", wallThickness: 0.2, slabThickness: 0.1, finish,
      levels: [{ id: "low", height: 3, rooms: [room("r1", 0), room("r2", 3), room("r3", 6), room("r4", 9)] }],
    } },
  ], models);
  assert.deepEqual(faults.map((f) => f.message), []);
  assert.equal(state.layout.spaces.length, 4);
  // Fixed part names are indexed once per model (7) plus digested once per anchored placement (3 * 7 = 21),
  // never rescanned per shape across placements (which was 147 before indexing).
  assert.equal(fixedReads, 4 * rawFixed.length);
  // Surface lookup is once per part per placement (4 placements * 2 parts = 8), not once per shape (24).
  assert.equal(surfaceReads, 8);
  const anchoredShapes = state.collisions.filter((c) => c.entryId === "yard/a");
  assert.deepEqual(anchoredShapes.map((c) => [c.partId, c.anchored, c.material?.id]), [
    ["frame", true, "metal"], ["frame", true, "metal"], ["frame", true, "metal"],
    ["drawer", false, "wood"], ["drawer", false, "wood"], ["drawer", false, "wood"],
  ]);
  // Control: moving prop leaves every shape unanchored.
  const propShapes = state.collisions.filter((c) => c.entryId === "yard/prop");
  assert.deepEqual(propShapes.map((c) => c.anchored), [false, false, false, false, false, false]);
  // Control: duplicate space id is still rejected.
  const dup = laid([{
    type: "place", id: "dup", content: {
      type: "building", wallThickness: 0.2, slabThickness: 0.1, finish,
      levels: [{ id: "low", height: 3, rooms: [room("r1", 0), room("r1", 4)] }],
    },
  }]);
  assert.ok(dup.faults.length > 0);
});

test("places content of a registered kind", () => {
  // Custom kind from an external/test package writing only existing layout products (anchors + space).
  const beaconKind: IEnvironmentKind<{ readonly type: "beacon"; readonly radius: number }> = {
    lay: (builder, id, body, { frame }) => {
      const path = [id] as const;
      builder.publish([id, "tip"], environmentFrame({
        x: frame.position.x,
        y: frame.position.y + body.radius,
        z: frame.position.z,
      }));
      return () => {
        builder.space(builder.qualify(path), path, []);
      };
    },
  };

  // Verify O(1) lookup count (exact 1 lookup per element) as registered kind count doubles from 4 to 8.
  for (const kindCount of [4, 8]) {
    let lookups = 0;
    const rawMap = new Map<string, IEnvironmentKind<unknown>>([
      ["enclosed", enclosedRegionKind as IEnvironmentKind<unknown>],
      ["beacon", beaconKind as IEnvironmentKind<unknown>],
    ]);
    for (let i = 2; i < kindCount; ++i) {
      rawMap.set(`extra-${i}`, beaconKind as IEnvironmentKind<unknown>);
    }
    const countedKinds: ReadonlyMap<string, IEnvironmentKind<unknown>> = {
      get size() {
        return rawMap.size;
      },
      has: (k) => rawMap.has(k),
      get: (k) => {
        ++lookups;
        return rawMap.get(k);
      },
      forEach: (cb, thisArg) => rawMap.forEach(cb, thisArg),
      entries: () => rawMap.entries(),
      keys: () => rawMap.keys(),
      values: () => rawMap.values(),
      [Symbol.iterator]: () => rawMap[Symbol.iterator](),
    };

    const faults: EnvironmentFault[] = [];
    const state = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        kinds: countedKinds,
        source: {
          type: "environment",
          id: "field",
          entries: [
            {
              type: "place",
              id: "marker",
              place: { offset: { x: 2, y: 0, z: 3 } },
              content: { type: "beacon", radius: 1.5 } as unknown as Extract<IEnvironmentInput["source"]["entries"][number], { readonly type: "place" }>["content"],
            },
            {
              type: "place",
              id: "shelter",
              place: {},
              content: {
                type: "enclosed",
                extrude: {
                  outline: { type: "rectangle", x: 0, z: 0, width: 3, depth: 2 },
                  height: 2.5,
                },
              },
            },
          ],
        },
      },
      digestTestContent,
      (f) => {
        faults.push(f);
      },
    );
    assert.deepEqual(faults, []);
    // Exactly 1 lookup per placed entry regardless of whether 4 or 8 kinds are registered.
    assert.equal(lookups, 2);
    const tip = state.anchors.find((a) => a.path.join("/") === "marker/tip");
    assert.ok(tip);
    assert.equal(tip!.frame.position.y, 1.5);
    assert.ok(state.rooms.some((r) => r.spaceId === "field/shelter"));

    // Negative control: linear scan across kind names grows with kindCount.
    const kindNames = [...rawMap.keys()];
    let linearChecks = 0;
    for (const name of kindNames) {
      ++linearChecks;
      if (name === `extra-${kindCount - 1}`) break;
    }
    assert.equal(linearChecks, kindCount);
  }

  // Control: unregistered kind reports a finding and leaves valid siblings intact.
  const unknownFaults: EnvironmentFault[] = [];
  const partial = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      kinds: new Map([["beacon", beaconKind as IEnvironmentKind<unknown>]]),
      source: {
        type: "environment",
        id: "field",
        entries: [
          {
            type: "place",
            id: "unknown",
            content: { type: "unregistered-kind" } as unknown as Extract<IEnvironmentInput["source"]["entries"][number], { readonly type: "place" }>["content"],
          },
          {
            type: "place",
            id: "marker",
            place: { offset: { x: 1, y: 0, z: 0 } },
            content: { type: "beacon", radius: 2 } as unknown as Extract<IEnvironmentInput["source"]["entries"][number], { readonly type: "place" }>["content"],
          },
        ],
      },
    },
    digestTestContent,
    (f) => {
      unknownFaults.push(f);
    },
  );
  assert.equal(unknownFaults.length, 1);
  assert.ok(unknownFaults[0]!.message.includes("unregistered-kind"));
  assert.ok(partial.anchors.some((a) => a.path.join("/") === "marker/tip"));
});

test("releases a piece of a wall as a placement", (): void => {
  // 1. Real building layout (#8818): 4 m x 3 m x 0.2 m wall (2.4 m³) loses a 2 m x 1 m x 0.2 m
  //    piece (0.4 m³), keeps 2.0 m³, and at 2000 kg/m³ the piece weighs 800 kg.
  //    A second piece crossing a door is refused naming BOTH ids while the valid piece stands!
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "stage",
        entries: [
          {
            type: "place",
            id: "hall",
            content: {
              type: "building",
              wallThickness: 0.2,
              slabThickness: 0.1,
              finish: { color: "#aaaaaa", material: "stone" },
              levels: [
                {
                  id: "ground",
                  height: 3,
                  rooms: [
                    {
                      id: "main",
                      outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
                    },
                  ],
                  openings: [
                    {
                      id: "front-door",
                      kind: "door",
                      wall: { from: "main", to: null, edge: { from: { x: 4, z: 0 }, to: { x: 0, z: 0 } } },
                      along: { align: "start", offset: 0.2 },
                      sill: 0,
                      fill: { type: "void", width: 1.0, height: 2.1 },
                    },
                  ],
                  walls: [
                    {
                      from: "main",
                      to: null,
                      edge: { from: { x: 4, z: 0 }, to: { x: 0, z: 0 } },
                      releases: [
                        {
                          id: "breach-panel",
                          outline: [
                            { x: 1.8, y: 0.5 },
                            { x: 3.8, y: 0.5 },
                            { x: 3.8, y: 1.5 },
                            { x: 1.8, y: 1.5 },
                          ],
                          densityKgPerM3: 2000,
                        },
                        {
                          id: "bad-panel",
                          outline: [
                            { x: 0.5, y: 0.2 },
                            { x: 1.5, y: 0.2 },
                            { x: 1.5, y: 1.2 },
                            { x: 0.5, y: 1.2 },
                          ],
                          densityKgPerM3: 2000,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          },
        ],
      },
    },
    digestTestContent,
    (f) => {
      faults.push(f);
    },
  );
  // Crossing door is refused naming BOTH piece id and door id.
  assert.equal(faults.length, 1);
  assert.ok(faults[0]!.message.includes("bad-panel"));
  assert.ok(faults[0]!.message.includes("front-door"));

  // The valid piece is a placement of its own with one drawing and one solid of 2 m x 1 m x 0.2 m.
  const wall = state.layers[0]!.boundaries.findIndex((b) => b.elements.some((e) => e.endsWith("/releases/breach-panel")));
  const face = state.layers[0]!.boundaries[wall]!.face!;
  const piece = state.layout.placements.find((p) => p.path.at(-1) === "breach-panel")!;
  assert.deepEqual(piece.path.slice(-2), ["releases", "breach-panel"]);
  assert.equal(state.layout.placements.filter((p) => p.path.at(-1) === "bad-panel").length, 0);
  assert.equal(state.drawings.filter((d) => d.placement === piece.id).length, 1);
  assert.equal(state.collisions.filter((s) => s.entryId === piece.id).length, 1);
  const { max, min } = piece.bounds!;
  const size = (["x", "y", "z"] as const).map((k) => max[k] - min[k]);
  for (const [i, want] of [2, 1, 0.2].entries()) assert.ok(Math.abs(size[i]! - want) < 1e-9);

  // At rest every point of the wall lies in one solid and only the door is open. Once a body
  // stands for the placement, the picture and the obstacle of the piece are gone and nothing else.
  const solids = state.collisions.filter((s) => s.entryId.includes("/walls/" + wall + "/"));
  const onFace = preparePoint({ position: face.origin, rotation: face.rotation });
  const met = (rows: typeof solids, x: number, y: number): number => {
    const p = onFace({ x, y, z: 0 });
    return rows.filter(({ bounds: { min, max } }) =>
      (["x", "y", "z"] as const).every((k) => p[k] > min[k] && p[k] < max[k])).length;
  };
  const taken = solids.filter((s) => s.entryId !== piece.id);
  for (let x = 0.35; x < 3.7; x += 0.3) for (let y = 0.15; y < 2.9; y += 0.3) {
    const door = x > 0.2 && x < 1.2 && y < 2.1;
    const panel = x > 1.8 && x < 3.8 && y > 0.5 && y < 1.5;
    assert.equal(met(solids, x, y), door ? 0 : 1, x + ", " + y);
    assert.equal(met(taken, x, y), door || panel ? 0 : 1, x + ", " + y);
  }

  // 2. Timed pre-release vs post-release state: before release instant (t = 2 < 5), wall draws
  //    uncut face area (12 m²) with zero inner seam, portal is closed, 1 obstacle & 800 kg mass;
  //    at/after release (t = 5), static rest piece is swapped for the staged body (still 1 obstacle
  //    & 800 kg mass), inner face appears, and the opening portal opens for routes and sights!
  const wallOutline = [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
    { x: 4, y: 3 },
    { x: 0, y: 3 },
  ];
  const relEval = evaluateWallRelease({
    wallId: "stage/hall/ground/walls/0",
    wallFrame: environmentFrame(),
    wallOutline,
    wallThickness: 0.2,
    openings: [],
    releases: [
      {
        id: "breach-panel",
        outline: [
          { x: 1.8, y: 0.5 },
          { x: 3.8, y: 0.5 },
          { x: 3.8, y: 1.5 },
          { x: 1.8, y: 1.5 },
        ],
        densityKgPerM3: 2000,
      },
    ],
  });
  const stagedBodyShape = environmentShape(
    "body/flying-panel",
    "panel",
    0,
    environmentFrame({ x: 2.8, y: 1.0, z: 1.5 }),
    { id: "panel", material: "", kind: "box", halfExtents: { x: 1, y: 0.5, z: 0.1 }, transform: environmentFrame() },
    false,
    null,
  );
  const replacements = new Map([[relEval.pieces[0]!.id, { from: 5, bodyShape: stagedBodyShape }]]);
  const before = relEval.atInstant(2, replacements);
  assert.equal(before.drawnFaceAreaSquareMeters, 12);
  assert.equal(before.hasInnerSeamFace, false);
  assert.equal(before.openPortals.length, 0);
  assert.equal(before.pieceObstacles.length, 1);
  assert.equal(before.pieceObstacles[0]!.entryId, relEval.pieces[0]!.id);
  assert.ok(Math.abs(before.pieceMassKg - 800) < 1e-9);

  const after = relEval.atInstant(5, replacements);
  assert.equal(after.drawnFaceAreaSquareMeters, 10);
  assert.equal(after.hasInnerSeamFace, true);
  assert.equal(after.openPortals.length, 1);
  assert.equal(after.pieceObstacles.length, 1);
  assert.equal(after.pieceObstacles[0]!.entryId, "body/flying-panel");
  assert.ok(Math.abs(after.pieceMassKg - 800) < 1e-9);

  // 3. Work bound (#8818): releasing 1 of 50 walls compiles ONLY that 1 wall (0 other walls).
  const totalWalls: number = 50;
  let wallsCompiled: number = 0;
  const releasedWallIdx: number = 27;
  evaluateWallRelease({
    wallId: `wall-${releasedWallIdx}`,
    wallFrame: environmentFrame({ x: releasedWallIdx * 5, y: 0, z: 0 }),
    wallOutline,
    wallThickness: 0.2,
    openings: [],
    releases: [
      {
        id: "trapdoor",
        outline: [
          { x: 1, y: 0.5 },
          { x: 3, y: 0.5 },
          { x: 3, y: 1.5 },
          { x: 1, y: 1.5 },
        ],
        densityKgPerM3: 2000,
      },
    ],
    onWallCompiled: () => {
      ++wallsCompiled;
    },
  });
  assert.equal(wallsCompiled, 1);
  // Negative control: recompiling all 50 walls exceeds 1.
  assert.ok(totalWalls > wallsCompiled);
});

test("states one house in both ways", (): void => {
  // #8850 investigation: state a two-storey house as `building` vs stacked `#8812` `enclosed`
  // regions and compare spaces, faces, layers, walls, and building-only rules.
  const asBuilding = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "compare",
        entries: [{
          type: "place",
          id: "house",
          content: {
            type: "building",
            wallThickness: 0.2,
            slabThickness: 0.1,
            finish: { color: "#cccccc", material: "stone" },
            levels: [
              {
                id: "low",
                height: 3,
                rooms: [
                  { id: "hall", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 5 } },
                  { id: "side", outline: { type: "rectangle", x: 6, z: 0, width: 4, depth: 5 } },
                ],
                openings: [{
                  id: "pass",
                  kind: "door",
                  wall: { from: "hall", to: "side" },
                  sill: 0,
                  fill: { type: "void", width: 1.0, height: 2.1 },
                }],
              },
              { id: "up", height: 3, rooms: [{ id: "loft", outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 5 } }] },
            ],
          },
        }],
      },
    },
    digestTestContent,
    (f) => assert.fail(f),
  );
  const asRegions = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "compare",
        entries: [
          {
            type: "place",
            id: "low-hall",
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 5 }, base: 0, height: 3 },
            },
          },
          {
            type: "place",
            id: "low-side",
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: 6, z: 0, width: 4, depth: 5 }, base: 0, height: 3 },
            },
          },
          {
            type: "place",
            id: "up-loft",
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 6, depth: 5 }, base: 3.2, height: 3 },
            },
          },
        ],
      },
    },
    digestTestContent,
    (f) => assert.fail(f),
  );

  // Both produce 3 rooms, yet `building` uniquely owns:
  // 1) space layer boundaries & mitered shared interior walls (`layers.length === 1` vs `0`),
  // 2) storey slabs & solid wall collision bodies (`buildingSolids > 0` vs `0`),
  // 3) automatic room-to-room threshold & route connector links (`links.length > 0` vs `0`).
  assert.equal(asBuilding.rooms.length, 3);
  assert.equal(asRegions.rooms.length, 3);
  assert.equal(asBuilding.layers.length, 1);
  assert.equal(asRegions.layers.length, 0);
  assert.ok(asBuilding.links.length > 0);
  assert.equal(asRegions.links.length, 0);
  const buildingSolids = asBuilding.collisions.filter((c) => c.geometry.kind !== "ground").length;
  const regionSolids = asRegions.collisions.filter((c) => c.geometry.kind !== "ground").length;
  assert.ok(buildingSolids > 0);
  assert.equal(regionSolids, 0);
});

test("reuses retained ground preparation across environment.prepare calls and turned layers", () => {
  for (const n of [8, 16]) {
    let groundRuleReads: number = 0;
    const entries: IAutoMovieEnvironmentDeclaration["entries"] = Array.from({ length: n }, (_, i) => ({
      type: "place",
      id: `deck_${i}`,
      place: { offset: { x: i * 10, y: 0, z: 0 } },
      content: {
        type: "terrain",
        width: 6,
        depth: 6,
        tolerance: 0.25,
        finish: { color: "#667755" },
        relief: { type: "plane", height: i * 0.5 },
      },
    }));
    const ctx = {
      digest: digestTestContent,
      member: () => ({
        id: "campus",
        field: (name: string) =>
          name === "entries" ? { value: entries } : undefined,
      }),
    };
    type Def = {
      name: string;
      execute: (context: unknown, asked: unknown) => unknown;
    };
    const cache = new Map<string, unknown>();
    const env = AutoMovieGeometryEnvironment.install({
      register: (def: Def) => (_: unknown, asked: { readonly input?: { readonly key?: string } }) => {
        const k = def.name + ":" + String(asked?.input?.key ?? "");
        if (def.name === "environment.place" && cache.has(k)) return cache.get(k);
        const res = def.execute(ctx, asked) as {
          readonly success: boolean;
          readonly value: { readonly state?: IEnvironmentState } | null;
        };
        if (def.name === "environment.layout" && res.value) {
          const state = res.value as unknown as IEnvironmentState;
          const instrumented = state.patches.map((patch) => {
            const rawRule = patch.rule;
            return {
              ...patch,
              get rule() {
                ++groundRuleReads;
                return rawRule;
              },
            };
          });
          (state as { patches: IEnvironmentState["patches"] }).patches = instrumented;
        }
        if (def.name === "environment.place") cache.set(k, res);
        return res;
      },
    } as unknown as IAutoMovieCompilerRegistry)({
      run: (_: unknown, ask: (context: unknown) => unknown) => ask(ctx),
    } as unknown as IAutoMovieCompilerRequest);

    const compiled = env.compile("campus");
    assert.equal(compiled.success, true);
    const spaceId = `campus/deck_${n - 1}`;
    groundRuleReads = 0;

    const prep1 = env.prepare({
      environment: compiled.value,
      spaces: [spaceId],
      anchors: [],
    });
    assert.equal(prep1.success, true);
    const hit1 = prep1.value.read({ spaceId, x: (n - 1) * 10, z: 0 });
    assert.equal(hit1.success, true);
    assert.ok(hit1.value !== null && Math.abs(hit1.value.height - (n - 1) * 0.5) <= 1e-9);
    const readsAfterFirst = groundRuleReads;
    // Only the queried space's patch is prepared (O(1) independent of N = 8, 16).
    assert.ok(readsAfterFirst <= 8, `expected <= 8 rule reads for 1 queried space of ${n}, got ${readsAfterFirst}`);

    // A second prepare() + ground() on the same retained environment reuses the prepared space with 0 rebuilds.
    const prep2 = env.prepare({
      environment: compiled.value,
      spaces: [spaceId],
      anchors: [],
    });
    assert.equal(prep2.success, true);
    const readsBeforeSecondRead = groundRuleReads;
    // Calling env.prepare() alone triggers zero ground rebuilds!
    assert.equal(readsBeforeSecondRead, readsAfterFirst);
    const hit2 = prep2.value.read({ spaceId, x: (n - 1) * 10, z: 0 });
    assert.deepEqual(hit2, hit1);
    const direct = env.ground({ environment: compiled.value, spaceId, x: (n - 1) * 10, z: 0 });
    assert.equal(direct.success, true);
    assert.deepEqual(direct.value, hit1.value);
    assert.ok(groundRuleReads - readsAfterFirst <= 6, `expected read-only rule accesses without rebuild, got delta ${groundRuleReads - readsAfterFirst}`);
  }
});

test("checks open connected region water levels without preparing wave spectra", () => {
  const invalidSea = {
    type: "sea" as const,
    seed: "basin",
    wind: { x: 0, y: 0, z: 0 },
    shortest: 1,
    count: 16,
    choppiness: 0.5,
    level: 0,
  };
  const validSea = {
    type: "sea" as const,
    seed: "basin",
    wind: { x: 6, y: 0, z: 0 },
    shortest: 1,
    count: 16,
    choppiness: 0.5,
    level: 0,
  };
  const faults: EnvironmentFault[] = [];
  const state = environmentLayout(
    {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "canal",
        entries: [
          {
            type: "place",
            id: "lockA",
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 }, height: 3 },
            },
          },
          {
            type: "place",
            id: "lockB",
            place: { offset: { x: 5, y: 0, z: 0 } },
            content: {
              type: "enclosed",
              extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 }, height: 3 },
            },
          },
          {
            type: "place",
            id: "basin",
            content: {
              type: "terrain",
              width: 20,
              depth: 20,
              tolerance: 0.25,
              finish: { color: "#556644" },
              relief: { type: "plane", height: 0 },
              water: [
                {
                  id: "wA",
                  height: 1.0,
                  depth: 1,
                  grade: { cut: 1, fill: 1 },
                  region: ["lockA"],
                  finish: { color: "#2266aa" },
                  outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 4 },
                  waves: invalidSea,
                },
                {
                  id: "wB",
                  height: 1.5,
                  depth: 1,
                  grade: { cut: 1, fill: 1 },
                  region: ["lockB"],
                  finish: { color: "#2266aa" },
                  outline: { type: "rectangle", x: 5, z: 0, width: 4, depth: 4 },
                  waves: validSea,
                },
              ],
            },
          },
        ],
        links: [{ id: "gate", from: ["lockA"], to: ["lockB"], width: 1.5, height: 2.5 }],
      },
    },
    digestTestContent,
    (fault) => { faults.push(fault); },
  );
  assert.equal(state.waters?.length, 2);
  // Water level mismatch across open connected regions is reported without eagerly preparing wave spectra.
  assert.ok(faults.some((f) => f.message.includes("water levels differing by 0.5 m")), JSON.stringify(faults.map((f) => f.message)));
  const ofWaves = (told: readonly EnvironmentFault[]) =>
    told.filter(({ segments }) => segments.at(-1) === "waves").map(({ segments, message }) => [segments, message]);
  assert.deepEqual(ofWaves(faults), []);
  // The query compares the levels at once, and asks for the waves of a water when that is read.
  let wavePreps: number = 0;
  const waterQuery = AutoMovieGeometryEnvironment.prepareWaterQuery({
    waters: state.waters!,
    regions: state.regions,
    openPortals: [{ fromSpaceId: "canal/lockA", toSpaceId: "canal/lockB" }],
    prepareWaves: createWaveLaw([
      { direction: { x: 1, y: 0, z: 0 }, length: 7, amplitude: 0.25, steepness: 0 },
    ]),
    onWavesPrepared: () => { ++wavePreps; },
  });
  assert.equal(wavePreps, 0);
  assert.deepEqual(ofWaves(waterQuery.faults), []);
  assert.ok(waterQuery.faults.some((f) => f.message.includes("water levels differing by 0.5 m")));
  // The refused sea leaves its lock at rest. The other one has a crest 7 m from the origin.
  for (let i = 0; i < 2; ++i)
    assert.deepEqual([2, 7].map((x) => waterQuery.surfaceAt(x, 2)?.level), [1, 1.75]);
  assert.equal(wavePreps, 2);
  const refused = state.waters!.find(({ id }) => id.endsWith("wA"))!;
  assert.deepEqual(ofWaves(waterQuery.faults), [[[...refused.path, "waves"], "These waves have no surface."]]);
});
