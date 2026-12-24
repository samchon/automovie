import type {
  IAutoMovieCompilerEnvironment, IAutoMovieEnvironmentReader, IAutoMovieMotionHumanObstacle,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { createRandom } from "../counter-random/createRandom";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { digestTestContent } from "../test/model/digestTestContent";
import { plantingPoints } from "./plantingPoints";
import { environmentFrame } from "./environmentFrame";
import { environmentAttempt } from "./environmentAttempt";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { environmentPatch } from "./environmentPatch";
import { environmentReader } from "./environmentReader";
import { environmentReport } from "./environmentReport";
import { firstBlock } from "./firstBlock";
import { stepCount } from "./stepCount";
import { terrainDrawing } from "./terrainDrawing";
import { supportProbes } from "./supportProbes";
import { walkableRegions } from "./walkableRegions";

function layout(entries: IEnvironmentInput["source"]["entries"]): IEnvironmentState {
  return environmentLayout({ source: { type: "environment", id: "yard", entries }, scope: [], models: { next: new Map() } },
    digestTestContent);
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
  assert.deepEqual(supportProbes(box, square(3, 4), []), square(3, 4));
  assert.deepEqual(supportProbes(box, square(-8, 8), [square(-6, 6)]), []);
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
  const beds = rule.beds.map((bed) => ({ ...bed, height: {
    ...bed.height, get originHeight() { ++reads; return bed.height.originHeight; },
  } }));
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
  assert.deepEqual(state.buildings[0]!.connectors.map((link) => [link.from, link.to]),
    [["low/hall", "low/den"], ["low/hall", "high/hall"]]);
  assert.equal(state.links[2]!.sections.length, 16);
  assert.equal(state.links[2]!.length, 7);
  const spaceId = "yard/house/high/hall";
  const sample = environmentGround(state.patches, new Set([spaceId]));
  assert.equal(sample({ spaceId, x: 2, z: 1 }), null);
  assert.equal(sample({ spaceId, x: 2, z: 3 })?.material, "stone");
});

test("invalid lift stops and a ride beyond the end retain separate findings", (): void => {
  const model = { type: "reference", target: "model", id: "cab" } as const;
  const result = environmentAttempt("environment.layout", () => layout([
    { type: "place", id: "lift", content: { type: "lift", wall: 0, gap: 0.1, car: { model, entrance: "entry" },
      doors: { type: "model", model }, stops: [{ id: "south", at: { type: "local", height: 1 } }],
      rest: { stop: "missing", doors: "closed" } } },
    { type: "place", id: "ride", content: { type: "ride",
      rail: { gauge: 1, width: 0.1, height: 0.2, segments: 2, finish: { color: "#eeeeee" } },
      path: { join: "straight", points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 5 }] },
      cars: [{ id: "cart", model, rest: 6 }] } },
  ]));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.segments.slice(3)), [["wall"], ["rest", "stop"], ["cars", "cart", "rest"]]);
  assert.deepEqual(result.errors[2]!.feasible, { kind: "range", minimum: 0, maximum: 5, unit: "m" });
});

test("a placement cycle appears once alongside an independent bad dimension", (): void => {
  const block = { type: "mass", finish: { color: "#ffffff" }, height: -1,
    outline: { type: "rectangle", x: 0, z: 0, width: 1, depth: 1 } } as const;
  const result = environmentAttempt("environment.layout", () => layout([
    { id: "a", type: "place", place: { on: ["b"] }, content: block },
    { id: "b", type: "place", place: { on: ["a"] }, content: block },
    { id: "c", type: "place", content: block },
  ]));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((e) => e.segments), [
    ["entries", "b", "place", "on"], ["entries", "c", "content", "height"],
  ]);
});

test("wall, neighbour and gap constraints report independent paths before resolving model dimensions", (): void => {
  const result = environmentAttempt("environment.layout", () => layout([
    { type: "place", id: "room", content: { type: "furnishing", room: { type: "size", width: 0, depth: 4 },
      pieces: [{ id: "desk", model: { type: "reference", target: "model", id: "desk" },
        relation: { type: "next", piece: "cabinet", minimumGap: 0, gap: -0.2 } }] } },
  ]));
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments.slice(3)), [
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
  assert.throws(() => environmentReader(state, { spaces: [], anchors: [["a", "b", "amenities", "spot"]] }));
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
  assert.throws(() => stepCount(Infinity, { count: 4 }, 4));
  assert.throws(() => stepCount(1, { count: 4 }, Infinity));
  assert.throws(() => stepCount(1, { count: 3, maximumRiser: 0.25 }, 4));
});

test("the world index keeps both touching solids in declaration order", (): void => {
  const state = layout(entries);
  const within = collisionIndex(state.collisions);
  const point = { x: 4, y: 2, z: 2 };
  assert.deepEqual(within({ min: point, max: point }), state.collisions);
  assert.deepEqual(within({ min: { ...point, y: 4 }, max: { ...point, y: 4 } }), [state.collisions[0]]);
  assert.throws(() => within({ min: point, max: { ...point, z: 0 } }));
});

test("transverse shoulder clearance keeps the first footfall and names a low aperture", (): void => {
  const passage: IAutoMovieCompilerEnvironment.IPassage = {
    from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0, z: 5 }, need: { breadth: 0.5, height: 1.7 },
    obstacles: [{ subject: "wall", bottom: 0, top: 3, footprint: [
      { x: -1, y: 0, z: 2 }, { x: 1, y: 0, z: 2 }, { x: 1, y: 0, z: 3 }, { x: -1, y: 0, z: 3 },
    ], apertures: [{ id: "gate", at: { x: 0, y: 0, z: 2.5 }, across: { x: 1, y: 0, z: 0 }, width: 1, height: 1.6 }] }],
  };
  const hit: IAutoMovieMotionHumanObstacle.IBlock | null = firstBlock(passage);
  assert.equal(hit?.distance, 2);
  assert.equal(hit?.cause, "headroom");
  assert.equal(hit?.aperture, "gate");
  assert.equal(firstBlock({ ...passage, need: { breadth: 1, height: 1.6 } }), null);
});
