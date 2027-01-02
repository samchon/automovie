import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentElementResults } from "./environmentElementResults";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";

// Each independent lowering creates its own bound readers. Compare the
// geometry keys and their incidence as well as the readings in both frames.
function comparableState(state: IEnvironmentState) {
  if (!state.shapeBounds) return state;
  const shapeBounds = [...state.shapeBounds].map(([geometry, measure]) => {
    const owners = state.collisions.filter((row) => row.geometry === geometry);
    assert.ok(owners.length);
    return {
      geometry,
      owners: owners.map(({ id, frame }) => ({
        id, bounds: measure(frame.position, frame.rotation),
      })),
      turned: measure({ x: 3, y: -1, z: 2 }, { x: 0, y: 0.6, z: 0, w: 0.8 }),
    };
  });
  return { ...state, shapeBounds };
}

function compareChild(
  actual: environmentElementResults.ISnapshot,
  expected: environmentElementResults.ISnapshot,
  key: string,
): void {
  const child = actual.children.get(key);
  const single = expected.children.get(key);
  assert.ok(child && single, key);
  const compare = (row: NonNullable<typeof child>) => ({
    ...row, localState: comparableState(row.localState), worldState: comparableState(row.worldState),
  });
  const got = compare(child);
  const wanted = compare(single);
  for (const [field, value] of Object.entries(wanted))
    assert.deepEqual(Reflect.get(got, field), value, `${key}.${field}`);
  assert.deepEqual(got, wanted);
}

function massEntry(
  id: string,
  x: number,
  z: number,
  options?: {
    readonly color?: string;
    readonly on?: readonly [string, ...string[]];
    readonly by?: readonly [string, ...string[]];
  },
): IAutoMovieEnvironmentEntry {
  return {
    type: "place",
    id,
    place: {
      ...(options?.on ? { on: options.on } : {}),
      ...(options?.by ? { by: options.by } : {}),
      offset: { x, y: 0, z },
    },
    content: {
      type: "mass",
      height: 1.5,
      finish: { color: options?.color ?? "#888888" },
      outline: { type: "rectangle", x: -0.5, z: -0.5, width: 1, depth: 1 },
    },
  };
}

function makeHouseInput(roomCount: number): IEnvironmentInput {
  const rooms = Array.from({ length: roomCount }, (_, i) => ({
    id: `room_${i}`,
    outline: { type: "rectangle" as const, x: i * 4, z: 0, width: 4, depth: 4 },
  }));
  const houseSource: IAutoMovieEnvironmentDeclaration = {
    type: "environment",
    id: "house",
    entries: [{
      type: "place",
      id: "bldg",
      content: {
        type: "building",
        wallThickness: 0.2,
        slabThickness: 0.2,
        finish: { color: "#dddddd" },
        levels: [{ id: "L0", height: 3, rooms }],
      },
    }],
  };
  return { scope: [], models: { next: new Map() }, source: houseSource };
}

function makeObjectModel(width: number, tag: string): IEnvironmentInput.IModel {
  const half: number = width / 2;
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  const parts = [{
    id: "body",
    name: null,
    material: null,
    attachedBone: null,
    geometry: { type: "primitive" as const, shape: { type: "box" as const, width, height: 1, depth: 1 } },
    transform: { translation: { x: 0, y: 0.5, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
  }];
  const affordances = [{
    id: "seat",
    extent: null,
    width,
    depth: 1,
    frame: { translation: { x: half, y: 0, z: 0 }, rotation: identity, scale: { x: 1, y: 1, z: 1 } },
  }];
  return {
    publication: {
      key: `crate-${width}-${tag}`,
      model: { id: "crate-model", surfaces: {}, material: "wood", substances: {}, affordances: [] },
    },
    scene: { id: "crate-model", name: null, parts, materials: [], affordances },
    fixed: ["body"],
    joints: [],
    laws: [],
    solids: {
      body: [{
        id: "body",
        kind: "box",
        material: "wood",
        transform: { position: { x: 0, y: 0.5, z: 0 }, rotation: identity },
        halfExtents: { x: half, y: 0.5, z: 0.5 },
      }],
    },
  } as unknown as IEnvironmentInput.IModel;
}

function assertDeepClose(actual: unknown, expected: unknown, path: string = "$"): void {
  if (typeof actual === "number" && typeof expected === "number") {
    assert.ok(
      Math.abs(actual - expected) <= 1e-12,
      `${path}: expected ${expected}, received ${actual} (diff ${Math.abs(actual - expected)})`,
    );
    return;
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    assert.equal(actual.length, expected.length, `${path}.length`);
    for (let i: number = 0; i < actual.length; ++i) {
      assertDeepClose(actual[i], expected[i], `${path}[${i}]`);
    }
    return;
  }
  if (actual instanceof Map && expected instanceof Map)
    return assertDeepClose([...actual].sort(), [...expected].sort(), path);
  if (
    actual !== null &&
    expected !== null &&
    typeof actual === "object" &&
    typeof expected === "object"
  ) {
    const aKeys = Object.keys(actual).sort();
    const eKeys = Object.keys(expected).sort();
    assert.deepEqual(aKeys, eKeys, `${path} keys`);
    if (aKeys.join() === "w,x,y,z") {
      // A turn and its negative are one turn.
      const [a, e] = [actual, expected] as Record<string, number>[];
      const dot: number = aKeys.reduce((sum, k) => sum + a![k]! * e![k]!, 0);
      if (dot < 0) actual = Object.fromEntries(aKeys.map((k) => [k, -a![k]!]));
    }
    for (const k of aKeys) {
      assertDeepClose(
        (actual as Record<string, unknown>)[k],
        (expected as Record<string, unknown>)[k],
        `${path}.${k}`,
      );
    }
    return;
  }
  assert.deepEqual(actual, expected, path);
}

function assertMatchesProductionLayout(
  input: IEnvironmentInput,
  snap: environmentElementResults.ISnapshot,
  options?: { readonly exactKeys?: boolean },
): void {
  const prodFaults: ReturnType<typeof environmentElementResults.evaluate>["faults"][number][] = [];
  const prod = environmentLayout(input, digestTestContent, (f) => { prodFaults.push(f); });
  assertDeepClose(snap.state.layout.placements, prod.layout.placements, "state.layout.placements");
  assert.deepEqual(snap.state.layout.spaces, prod.layout.spaces);
  assert.equal(snap.state.layout.id, prod.layout.id);
  assert.deepEqual(snap.state.layout.scope, prod.layout.scope);
  assert.ok(snap.state.worldKey.length > 0, "worldKey must be finalized");
  assert.ok(snap.state.layout.key.length > 0, "layout.key must be finalized");
  if (options?.exactKeys !== false) {
    assert.equal(snap.state.worldKey, prod.worldKey);
    assert.equal(snap.state.layout.key, prod.layout.key);
  }
  assertDeepClose(snap.state.anchors, prod.anchors, "state.anchors");
  // A ground's key digests its coordinates, which a projection rounds in another order.
  const solids = (rows: typeof prod.collisions) => options?.exactKeys !== false ? rows : rows.map((row) =>
    row.geometry.kind === "ground" ? { ...row, geometry: { ...row.geometry, key: "" } } : row);
  assertDeepClose(solids(snap.state.collisions), solids(prod.collisions), "state.collisions");
  const matches = (actual: unknown, expected: unknown, path: string): void =>
    options?.exactKeys === false ? assertDeepClose(actual, expected, path) : assert.deepEqual(actual, expected, path);
  matches(snap.state.drawings, prod.drawings, "state.drawings");
  assertDeepClose(snap.state.patches, prod.patches, "state.patches");
  assert.deepEqual(snap.state.grounds, prod.grounds);
  assert.deepEqual(snap.state.lights, prod.lights);
  assert.deepEqual(snap.state.sets, prod.sets);
  assertDeepClose(snap.state.terrain, prod.terrain, "state.terrain");
  assertDeepClose(snap.state.instances, prod.instances, "state.instances");
  assert.deepEqual(snap.state.props, prod.props);
  matches(snap.state.fixtures, prod.fixtures, "state.fixtures");
  matches(snap.state.hosts, prod.hosts, "state.hosts");
  matches(snap.state.tracks, prod.tracks, "state.tracks");
  assertDeepClose(snap.state.portals, prod.portals, "state.portals");
  assertDeepClose(snap.state.links, prod.links, "state.links");
  assertDeepClose(snap.state.layers, prod.layers, "state.layers");
  assertDeepClose(snap.state.rooms, prod.rooms, "state.rooms");
  assertDeepClose(snap.state.mounts, prod.mounts, "state.mounts");
  assertDeepClose(snap.state.sweeps, prod.sweeps, "state.sweeps");
  assertDeepClose(snap.state.mechanism, prod.mechanism, "state.mechanism");
  assert.deepEqual(snap.state.instanceModels, prod.instanceModels);
  assertDeepClose(snap.state.waters, prod.waters, "state.waters");
  const told = (f: (typeof prodFaults)[number]) =>
    [f.segments, f.message, f.origin?.segments ?? null, f.feasible ?? null, f.fix ?? null, f.measured ?? null];
  assert.deepEqual(snap.faults.map(told), prodFaults.map(told));
}

/** Turn about world up by whole degrees, scaled away from unit length on request. */
function yaw(degrees: number, length: number = 1): IAutoMovieRigidTransform["rotation"] {
  const half: number = degrees * Math.PI / 360;
  return { x: 0, y: Math.sin(half) * length, z: 0, w: Math.cos(half) * length };
}

describe("environmentElementResults D14 (#8793 / #7809 GV32)", () => {
  it("selects root lights after edits without lowering unrelated placements", () => {
    for (const count of [4, 8]) {
      const site = (color: string, entries: string[], move = 0): IEnvironmentInput => ({
        scope: [], models: { next: new Map() },
        source: {
          type: "environment", id: "yard",
          entries: [
            ...Array.from({ length: count }, (_, i) => massEntry("block" + i, i * 4, 0, i ? {} : { color })),
            { type: "place", id: "lamp/a", place: { offset: { x: move, y: 2, z: 0 } }, content: {
              type: "light", light: {
                type: "point", intensity: 1, range: 4, color: { r: 1, g: 1, b: 1, a: null, hex: null },
              },
            } },
          ],
          lightSets: [
            { id: "night", entries, image: null },
            ...(entries.length > 1 ? [{ id: "night", entries: [], image: null }] : []),
          ],
        },
      });
      const off = site("#334455", []);
      const paint = site("#778899", []);
      const lit = site("#778899", ["lamp/a"]);
      const invalid = site("#778899", ["lamp/a", "missing", "lamp/a"]);
      const moved = site("#778899", ["lamp/a"], 3);
      let previous: environmentElementResults.ISnapshot | undefined;
      for (const input of [off, paint, lit, invalid, moved, off]) {
        const result = environmentElementResults.evaluate(input, digestTestContent, previous);
        const fresh = environmentElementResults.evaluate(input, digestTestContent);
        assertMatchesProductionLayout(input, result);
        assert.deepEqual(result.state, fresh.state);
        assert.deepEqual(result.faults.map((f) => f.message), input === invalid ? [
          "Repeated light selection night", "Missing emitter missing", "Repeated light selection night",
        ] : []);
        assert.equal(fresh.counts.elementsLowered, count + 1);
        if (previous) {
          assert.equal(result.counts.elementsLowered, input === off || input === moved ? 1 : 0);
          assert.equal(result.counts.collisionsEvaluated, 0);
          assert.equal(previous.state.worldKey, result.state.worldKey);
        }
        previous = result;
      }
    }
  });

  it("limits digests to structure and output keys across independent edits", () => {
    const work: [number, number][] = [];
    for (const count of [12, 24]) {
      let previous: environmentElementResults.ISnapshot | undefined;
      for (const step of ["cold", "move", "paint", "metal", "gloss", "fault", "restore"]) {
        const entries: IAutoMovieEnvironmentEntry[] = Array.from({ length: count }, (_, i) => {
          const entry = massEntry(`m${i}`, i * 3, 0);
          if (i !== count - 2 || entry.type !== "place" || entry.content.type !== "mass") return entry;
          return {
            ...entry,
            place: { offset: { x: i * 3, y: 0, z: step === "cold" || step === "restore" ? 0 : 2 } },
            content: {
              ...entry.content,
              height: step === "fault" ? -1 : 1.5,
              finish: {
                color: ["paint", "metal", "gloss", "fault"].includes(step) ? "#ffaa33" : "#888888",
                metallic: step === "metal" || step === "gloss" ? 0.25 : 0,
                roughness: step === "gloss" ? -0 : 0,
              },
            },
          };
        });
        const input: IEnvironmentInput = {
          scope: [], models: { next: new Map() }, source: { type: "environment", id: "lot", entries },
        };
        let calls = 0;
        const current = environmentElementResults.evaluate(input, (value) => {
          ++calls;
          return digestTestContent(value);
        }, previous);
        const fresh = environmentElementResults.evaluate(input, digestTestContent);
        assert.deepEqual(current.state, fresh.state);
        assertMatchesProductionLayout(input, current);
        assert.equal(current.faults.length > 0, step === "fault");
        const lowered = step === "cold" ? count : step === "fault" || step === "restore" ? 1 : 0;
        assert.equal(current.counts.elementsLowered, lowered);
        if (lowered === 0) {
          assert.equal(current.counts.framesEvaluated, step === "move" ? 1 : 0);
          assert.equal(current.counts.appearancesEvaluated, step === "move" ? 0 : 1);
        }
        // Each isolated layout and the assembled scene finalize world and layout keys.
        work.push([calls, count + 2 * (lowered + 1)]);
        previous = current;
      }
    }
    assert.ok(work.every(([calls, bound]) => calls <= bound), JSON.stringify(work));
  });

  it("reads unavailable dependencies once across missing model edits and undo", () => {
    const count = 16;
    const entries: IAutoMovieEnvironmentEntry[] = Array.from({ length: count }, (_, i) => ({
      id: `m${i}`,
      type: "place",
      content: { type: "object", model: { type: "reference", target: "model", id: `a${i}` } },
    }));
    let previous: environmentElementResults.ISnapshot | undefined;
    const work: number[] = [];
    for (const omitted of [0, 3, 0]) {
      let reads = 0;
      const missing = entries.filter((_, i) => i !== omitted).map(({ id }) => id);
      const unavailable = new Proxy(missing, {
        get(target, key, receiver) {
          if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
          return Reflect.get(target, key, receiver);
        },
      });
      const input: IEnvironmentInput = {
        scope: [], models: { next: new Map() }, unavailable,
        source: { type: "environment", id: "dock", entries },
      };
      const current = environmentElementResults.evaluate(input, digestTestContent, previous);
      work.push(reads);
      const plain = { ...input, unavailable: missing };
      const fresh = environmentElementResults.evaluate(plain, digestTestContent);
      assert.deepEqual(current.state, fresh.state);
      assert.deepEqual(current.faults.map((fault) => ({ ...fault })), fresh.faults.map((fault) => ({ ...fault })));
      assertMatchesProductionLayout(plain, current);
      assert.equal(current.counts.elementsLowered, previous ? 2 : count);
      previous = current;
    }
    assert.ok(work.every((reads) => reads <= count - 1), JSON.stringify(work));
  });

  it("defers overlap preparation and charges each retained layout for its own queries", () => {
    const input: IEnvironmentInput = {
      scope: [], models: { next: new Map() },
      source: { type: "environment", id: "yard", entries: [massEntry("a", 0, 0), massEntry("b", 0.5, 0)] },
    };
    const first = environmentElementResults.evaluate(input, digestTestContent);
    let reads = 0;
    const elements = new Map(first.elements);
    for (const [id, record] of elements) {
      elements.set(id, {
        ...record,
        worldPlacements: record.worldPlacements.map((row) => {
          // Only the last box has a new identity. The index must compare
          // both bounds before it knows whether it can reuse the old tree.
          const bounds = id === "b" && row.bounds ? { ...row.bounds } : row.bounds;
          return { ...row, get bounds() { ++reads; return bounds; } };
        }),
      });
    }
    // An unchanged independent layout reuses its original index, including
    // the rows it closed over. Exercise that path before rebuilding from
    // the instrumented elements without the independent-order shortcut.
    const unchanged = environmentElementResults.evaluate(input, digestTestContent, { ...first, elements });
    assert.equal(unchanged.overlapIndex, first.overlapIndex);
    assert.deepEqual(unchanged.overlapsOf(first.placements[0]!.id), [first.placements[1]!.id]);
    assert.equal(reads, 0);
    const { independentOrder, ...prior } = first;
    assert.ok(independentOrder);
    const retained = environmentElementResults.evaluate(input, digestTestContent, { ...prior, elements });
    assert.notEqual(retained.overlapIndex, first.overlapIndex);
    const before = reads;
    const [a, b] = retained.placements;
    assert.deepEqual(retained.overlapsOf(a!.id), [b!.id]);
    const prepared = reads;
    assert.deepEqual(retained.overlapsOf(b!.id), [a!.id]);
    assert.equal(reads - prepared, 1);
    const full: IEnvironmentInput = {
      ...input, spaceLinks: [{ id: "walk", from: ["a"], to: ["b"], direction: "forward" }],
    };
    const cold = environmentElementResults.evaluate(full, digestTestContent);
    const warm = environmentElementResults.evaluate(full, digestTestContent, cold);
    assert.equal(warm.overlapIndex, cold.overlapIndex);
    assert.deepEqual(warm.overlapsOf(a!.id), [b!.id]);
    assert.deepEqual([before, cold.counts.overlapCandidatesChecked, warm.counts.overlapCandidatesChecked],
      [retained.placements.length, 0, 2]);
  });

  it("retains nested placement ordinals across a reorder", () => {
    const input = (index: number): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "stack", entries: [] },
      layouts: [{ path: ["floor", "east", "cell", "C"], iterations: [index, 2], input: makeHouseInput(1) }],
    });
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const index of [1, 0, 1]) {
      const current = input(index);
      const snapshot = environmentElementResults.evaluate(current, digestTestContent, previous);
      assert.ok(snapshot.placements.length);
      for (const p of snapshot.placements) {
        assert.deepEqual(p.path.slice(0, 4), ["floor", "east", "cell", "C"]);
        assert.deepEqual(p.iterations, [index, 2]);
      }
      if (previous) assert.equal(snapshot.counts.childSpacesLowered, 0);
      assertMatchesProductionLayout(current, snapshot);
      previous = snapshot;
    }
  });

  it("repaints a moved parcel without rebuilding its supports", () => {
    const land = (x: number, roughness: number): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "grounds", entries: [{
        id: "land", type: "place", place: { offset: { x, y: 3, z: 0 } }, content: {
          type: "terrain", width: 10, depth: 10, tolerance: 0.01, relief: { type: "plane" },
          finish: { color: "#778899", roughness },
        },
      }] },
    });
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const x of [20, 21, 20]) for (const roughness of [0.1, 0.9, 0.1]) {
      const input = land(x, roughness);
      const snapshot = environmentElementResults.evaluate(input, digestTestContent, previous);
      assert.equal(snapshot.state.terrain[0]!.frame.position.x, x);
      assert.equal(snapshot.state.terrain[0]!.finish.roughness, roughness);
      if (previous?.state.terrain[0]?.frame.position.x === x)
        assert.equal(snapshot.counts.supportsEvaluated, 0);
      assertMatchesProductionLayout(input, snapshot);
      previous = snapshot;
    }
  });

  it("diagnoses unknown room outlines and relations without losing independent neighbors", () => {
    const house = makeHouseInput(2);
    const entry = house.source.entries[0]!;
    assert.ok(entry.type === "place" && entry.content.type === "building");
    const level = entry.content.levels[0]!;
    const broken = level.rooms[0]!;
    const outline = { ...broken.outline, type: "triangle" } as unknown as typeof broken.outline;
    const faults: (readonly (string | number)[])[] = [];
    const state = environmentLayout({ ...house, source: { ...house.source, entries: [
      { ...entry, content: { ...entry.content, levels: [{ ...level, rooms: [
        { ...broken, outline }, level.rooms[1]!,
      ] }] } },
    ] } }, digestTestContent, (fault) => faults.push(fault.segments));
    assert.deepEqual(faults, [["entries", "bldg", "content", "levels", "L0", "rooms", "room_0", "outline", "type"]]);
    assert.equal(state.rooms.length, 1);
    const chair = { type: "reference", target: "model", id: "chair" } as const;
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("unit", chair)).value = makeObjectModel(0.5, "chair");
    const seat = { id: "seat", model: chair, relation: { type: "at", at: { x: 1, z: 0 } } } as const;
    for (const missing of [false, true]) {
      const refused: (readonly (string | number)[])[] = [];
      const invalid = missing ? { ...seat, id: "target", model: { part: undefined } }
        : { ...seat, id: "target", relation: { type: "unplaced" } };
      const result = environmentLayout({
        scope: [], models, ...(missing && { unavailable: ["unit"] }),
        source: { type: "environment", id: "house", entries: [{
          type: "place", id: "unit", content: {
            type: "furnishing", room: { type: "size", width: 8, depth: 6 },
            pieces: [invalid as unknown as typeof seat, seat],
          },
        }] },
      }, digestTestContent, (fault) => refused.push(fault.segments));
      assert.deepEqual(refused, missing ? [] : [["entries", "unit", "content", "pieces", "target", "relation", "type"]]);
      assert.ok(result.anchors.some(({ path }) => path[1] === "seat"));
      assert.ok(!result.anchors.some(({ path }) => path[1] === "target"));
    }
  });

  it("projects independent furnished entries and follows a moved piece without touching siblings", () => {
    for (const count of [4, 8]) {
      const chair = { type: "reference", target: "model", id: "chair" } as const;
      const models: IEnvironmentInput["models"] = { next: new Map() };
      let reads = 0;
      const model = makeObjectModel(0.5, "chair");
      const entries: IAutoMovieEnvironmentEntry[] = [];
      for (let i = 0; i < count; ++i) {
        const id = "room" + i;
        pathNode(models, placedModelPath(id, chair)).value = {
          ...model, get scene() { ++reads; return model.scene; },
        };
        entries.push({
          type: "place", id, place: { offset: { x: 12 * i, y: 0, z: 0 } },
          content: {
            type: "furnishing", room: { type: "size", width: 8, depth: 6 },
            pieces: [{ id: "seat", model: chair, relation: { type: "at", at: { x: 1, z: 0 } } }],
          },
        });
      }
      const site = (x: number): IEnvironmentInput => ({
        scope: [], models, source: {
          type: "environment", id: "street",
          entries: [
            massEntry("mark", 0, 0, { on: ["room0", "seat"] }),
            ...entries.map((entry, i) => i || entry.type !== "place" ? entry
              : { ...entry, place: { offset: { x, y: 0, z: 0 }, turn: { x: 0, y: 1, z: 0, w: 0 } } }),
          ],
        },
      });
      const first = environmentElementResults.evaluate(site(0), digestTestContent);
      assert.ok(reads >= count);
      let previous = first;
      for (const x of [2, 0]) {
        reads = 0;
        const input = site(x);
        const current = environmentElementResults.evaluate(input, digestTestContent, previous);
        assert.equal(reads, 0);
        assert.equal(current.counts.elementsLowered, 0);
        assert.equal(current.counts.framesEvaluated, 2);
        assert.deepEqual(current.faults, []);
        assert.equal(current.anchors.find(({ path }) => path[0] === "mark")!.frame.position.x, x - 1);
        assertMatchesProductionLayout(input, current);
        assert.ok(reads >= count);
        previous = current;
      }
      assert.deepEqual(previous.state, first.state);
    }
  });

  it("counts preparation of independent rooms after one edit", () => {
    const measures: [number, number, number, number, number][] = [];
    const coldWork: [number, number, number][] = [];
    for (const rooms of [8, 16]) for (const shared of [true, false]) for (const unused of [false, true]) {
      let visits = 0;
      const wing = (width: number, tag: string): IEnvironmentInput => {
        const chair = { type: "reference", target: "model", id: "stool" } as const;
        const { layout: source } = saloonSpace("wing", {
          opening: { fill: { type: "void", width, height: 2 } },
          entries: [{ type: "place", id: "seats", content: {
            type: "furnishing", room: { type: "room", room: ["wing", "ground", "hall"] },
            rows: [{ id: "row", keys: ["a", "b"], wall: "-z", gap: 0.2,
              pieces: [{ id: "stool", model: chair, relation: { type: "at", at: { x: 0, z: 0 } } }] }],
          } }],
        });
        const models: IEnvironmentInput["models"] = { next: new Map() };
        const stool = makeObjectModel(0.5, tag);
        pathNode(models, placedModelPath("seats", chair)).value = {
          ...stool, get scene() { ++visits; return stool.scene; },
        };
        return { models, source, scope: [] };
      };
      const common = wing(0.9, "common");
      const wings = Array.from({ length: rooms / 2 }, (_, i) => shared ? common : wing(0.9, String(i)));
      const changed = wing(1.2, shared ? "common" : "0");
      const input = (first: IEnvironmentInput): IEnvironmentInput => ({
        source: { type: "environment", id: "street", entries: [] }, models: { next: new Map() }, scope: [],
        ...(unused && { kinds: new Map([["unused", { lay: () => assert.fail("unused extension") }]]) }),
        layouts: wings.map((item, index) => ({
          path: ["block", String(index)], input: index ? item : first,
          frame: { position: { x: 10 * index, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        })),
      });
      const cold = environmentElementResults.evaluate(input(wings[0]!), digestTestContent);
      coldWork.push([cold.counts.childSpacesLowered, visits, shared ? 1 : wings.length]);
      assert.deepEqual(cold.faults.map((f) => f.message), []);
      assert.equal(cold.spaces.length, rooms);
      visits = 0;
      const edit = environmentElementResults.evaluate(input(changed), digestTestContent, cold);
      const work = [edit.counts.childSpacesLowered, visits] as const;
      visits = 0;
      const undo = environmentElementResults.evaluate(input(wings[0]!), digestTestContent, edit);
      // Reusing the edited result must leave the original projection and every
      // unaffected occurrence intact, even when all definitions are distinct.
      for (let index = 1; index < wings.length; ++index) {
        const path = JSON.stringify(["block", String(index)]);
        assert.ok(cold.children.has(path));
        assert.equal(edit.children.get(path), cold.children.get(path));
        assert.equal(undo.children.get(path), cold.children.get(path));
      }
      measures.push([...work, undo.counts.childSpacesLowered, visits, shared ? 0 : 1]);
      assert.deepEqual(edit.state, environmentElementResults.evaluate(input(changed), digestTestContent).state);
      assert.deepEqual(undo.state, cold.state);
      assert.deepEqual(undo.placements, cold.placements);
      assert.notDeepEqual(edit.state.layers, cold.state.layers);
    }
    assert.ok(measures.every(([lowered, reads, undone, restored, missing]) =>
      lowered === 1 && undone === missing && reads === 8 && restored === reads * missing), JSON.stringify(measures));
    assert.ok(coldWork.every(([lowered, reads, definitions]) =>
      lowered === definitions && reads === 8 * definitions), JSON.stringify(coldWork));
  });

  it("binds repeated rooms, furniture and doors to literal paths like independent layouts", () => {
    const chair = { type: "reference", target: "model", id: "chair" } as const;
    const definition = (width: number): IEnvironmentInput => {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("seats", chair)).value = makeObjectModel(width, "oak");
      const { layout: source } = saloonSpace("hall", {
        entries: [{ type: "place", id: "seats", content: {
          type: "furnishing", room: { type: "room", room: ["wing", "ground", "hall"] },
          rows: [{ id: "r", keys: ["a", "b"], wall: "-z", gap: 0.2,
            pieces: [{ id: "chair", model: chair, relation: { type: "at", at: { x: 0, z: 0 } } }] }],
        } }],
      });
      return { scope: [], source, models };
    };
    const wing = definition(0.5);
    const layouts = [wing, definition(0.5), definition(0.7), wing].map((input, i) => ({
      path: ["lot/%", String(i)], iterations: [i, 2], input,
    }));
    const site: IEnvironmentInput = {
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "s/%", entries: [] }, layouts,
    };
    const cold = environmentElementResults.evaluate(site, digestTestContent);
    assert.deepEqual(cold.faults, []);
    assertMatchesProductionLayout(site, cold);
    const before = structuredClone(cold.state);
    const moved = { ...site, layouts: layouts.map((row, i) => ({
      ...row, frame: { position: { x: 10 * i, y: i, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    })) };
    const edit = environmentElementResults.evaluate(moved, digestTestContent, cold);
    assert.equal(edit.counts.childSpacesLowered, 0);
    for (const row of moved.layouts) {
      const single = environmentElementResults.evaluate({ ...site, layouts: [row] }, digestTestContent);
      const path = JSON.stringify(row.path);
      compareChild(edit, single, path);
      assert.equal(digestTestContent(edit.children.get(path)!.worldState),
        digestTestContent(single.children.get(path)!.worldState));
      assert.deepEqual(edit.placements.filter((p) => p.path[1] === row.path[1]), single.placements);
    }
    assert.deepEqual(edit.state, environmentElementResults.evaluate(moved, digestTestContent).state);
    // Change a shared model in place, then restore it. The old snapshot remains readable.
    const model = pathNode(wing.models, placedModelPath("seats", chair));
    const original = model.value!;
    model.value = makeObjectModel(0.6, "birch");
    const changed = environmentElementResults.evaluate(site, digestTestContent, edit);
    assertMatchesProductionLayout(site, changed);
    model.value = original;
    const undo = environmentElementResults.evaluate(site, digestTestContent, changed);
    assert.deepEqual(undo.state, before);
    assert.deepEqual(cold.state, before);
    assert.deepEqual([cold, changed, undo].map((s) => s.counts.childSpacesLowered), [2, 1, 0]);
    // Generated draw models have writable parts. A second occurrence owns its edit.
    const first = cold.children.get(JSON.stringify(layouts[0]!.path))!.worldDrawings[0]!.model;
    const second = cold.children.get(JSON.stringify(layouts[1]!.path))!.worldDrawings[0]!.model;
    const originalMaterial = first.parts[0]!.material;
    assert.ok(originalMaterial);
    second.parts[0]!.material = null;
    assert.equal(first.parts[0]!.material, originalMaterial);
  });

  it("reuses rotated rooms before the first surviving occurrence and across new paths", () => {
    for (const count of [4, 8]) for (const full of [false, true]) {
      const wing: IEnvironmentInput = {
        scope: [], models: { next: new Map() }, source: saloonSpace("wing", { place: { turn: yaw(37) } }).layout,
      };
      const site = (offset: number, size: number): IEnvironmentInput => ({
        scope: [], models: { next: new Map() },
        source: { type: "environment", id: "site", entries: [],
          ...(full && { lightSets: [{ id: "night", entries: [], image: null }] }) },
        layouts: Array.from({ length: size }, (_, i) => ({
          path: ["wing", String(offset + i)], input: wing, iterations: [i],
          frame: { position: { x: 14 * i, y: i, z: 1 }, rotation: yaw(23 + 17 * i) },
        })),
      });
      const initial = environmentElementResults.evaluate(site(1, 1), digestTestContent);
      const before = structuredClone(initial.state);
      let previous = initial;
      const work: number[] = [];
      for (const next of [site(0, count), site(count, count), site(1, 1)]) {
        previous = environmentElementResults.evaluate(next, digestTestContent, previous);
        const fresh = environmentElementResults.evaluate(next, digestTestContent);
        assert.deepEqual(previous.faults, []);
        assert.deepEqual(previous.state, fresh.state);
        assertMatchesProductionLayout(next, previous, { exactKeys: false });
        for (const row of next.layouts!) {
          const single = environmentElementResults.evaluate({ ...next, layouts: [row] }, digestTestContent);
          const key = JSON.stringify(row.path);
          compareChild(previous, single, key);
        }
        work.push(previous.counts.childSpacesLowered, fresh.counts.childSpacesLowered);
      }
      assert.deepEqual(initial.state, before);
      assert.deepEqual(work, [0, 1, 0, 1, 0, 1]);
    }
  });

  it("returns from a tilted occurrence to the exact upright room and solid bounds", () => {
    const wing = makeHouseInput(2);
    const site = (rotation: IAutoMovieRigidTransform["rotation"]): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "hill", entries: [] },
      layouts: [{ path: ["wing"], input: wing, frame: { position: { x: 9, y: 1, z: -2 }, rotation } }],
    });
    const tilted = environmentElementResults.evaluate(site({ x: 1, y: 0, z: 0, w: 0 }), digestTestContent);
    const upright = site(yaw(37));
    const edit = environmentElementResults.evaluate(upright, digestTestContent, tilted);
    const fresh = environmentElementResults.evaluate(upright, digestTestContent);
    assert.deepEqual(edit.faults, fresh.faults);
    assert.deepEqual(edit.placements.map((p) => p.bounds), fresh.placements.map((p) => p.bounds));
    assert.deepEqual(edit.state, fresh.state);
    const moved = environmentElementResults.evaluate(site(yaw(53)), digestTestContent, edit);
    assert.deepEqual(moved.state, environmentElementResults.evaluate(site(yaw(53)), digestTestContent).state);
    assert.equal(moved.counts.childSpacesLowered, 0);
  });

  it("projects a reused opening fixture at each occurrence's own frame", () => {
    const wing: IEnvironmentInput = { models: { next: new Map() }, scope: [], source: saloonSpace("hall").layout };
    const input: IEnvironmentInput = {
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [] },
      layouts: [1, 2].map((x) => ({
        path: [String(x)], input: wing,
        frame: { position: { x, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      })),
    };
    const direct = environmentLayout(input, digestTestContent, (fault) => { throw fault; });
    const shared = environmentElementResults.evaluate(input, digestTestContent);
    assert.deepEqual(shared.state.fixtures, direct.fixtures);
    assert.equal(shared.counts.childSpacesLowered, 1);
  });

  it("shares a qualified definition across literal paths without sharing ids or different seeds", () => {
    for (const count of [4, 8]) {
      const keys = ["__proto__", "a/b", ...Array.from({ length: count - 2 }, (_, i) => String(i))];
      const site = (order: string[], seed: number, name: string): IEnvironmentInput => ({
        scope: [], source: { type: "environment", id: "court", entries: [] }, models: { next: new Map() },
        layouts: order.map((key, i) => {
          const path = ["row", key];
          const definitionId = key === "a/b" ? name : "bay";
          const source: IAutoMovieEnvironmentDeclaration = {
            type: "environment", id: JSON.stringify([...path, definitionId]),
            seed: key === "__proto__" ? seed : 1, entries: [massEntry("desk", 0, 0)],
          };
          return { path, definitionId, iterations: [i],
            input: { source, scope: [], models: { next: new Map() }, key: digestTestContent(source) },
            frame: { position: { x: 4 * i, y: 0, z: 0 }, rotation: yaw(0) } };
        }),
      });
      const initial = site(keys, 1, "bay");
      let previous: environmentElementResults.ISnapshot | undefined;
      const work = [];
      for (const input of [initial, site([...keys].reverse(), 1, "bay"), site(keys, 2, "annex"), initial]) {
        const current = environmentElementResults.evaluate(input, digestTestContent, previous);
        work.push(current.counts.childSpacesLowered);
        assert.deepEqual(current.faults, []);
        assertMatchesProductionLayout(input, current);
        assert.deepEqual(current.state, environmentElementResults.evaluate(input, digestTestContent).state);
        for (const { path, input: child } of input.layouts!)
          assert.equal(current.children.get(JSON.stringify(path))!.localState.layout.id, child.source.id);
        previous = current;
      }
      assert.deepEqual(work, [1, 0, 2, 0]);
    }
  });

  it("shares a locally turned rectangular mass across oblique keyed moves, edits and restore", () => {
    const site = (keys: string[], width: number, shift: number): IEnvironmentInput => ({
      scope: [], models: { next: new Map() },
      source: { type: "environment", id: "yard", entries: [] },
      layouts: keys.map((key, index) => {
        const source: IAutoMovieEnvironmentDeclaration = {
          type: "environment", id: "bay", entries: [{
            type: "place", id: "bench", place: { turn: yaw(29), offset: { x: 1, y: 0, z: -1 } },
            content: {
              type: "mass", height: 1.5, finish: { color: "#888888" },
              outline: { type: "rectangle", x: 0, z: 0, width: key === "b" ? width : 2, depth: 0.5 },
            },
          }],
        };
        return {
          path: ["bay", key], iterations: [index],
          input: { scope: [], models: { next: new Map() }, source, key: digestTestContent(source) },
          frame: { position: { x: 12 * index + shift, y: 0, z: index }, rotation: yaw(37 + index * 11) },
        };
      }),
    });
    for (const count of [4, 8]) {
      const keys = Array.from({ length: count }, (_, i) => String.fromCharCode(97 + i));
      const reversed = [...keys].reverse();
      const first = site(keys, 2, 0);
      let previous: environmentElementResults.ISnapshot | undefined;
      const work: number[] = [];
      for (const input of [first, site(reversed, 2, 3), site(reversed, 3, 3), site(keys, 3, 0), first]) {
        const next = environmentElementResults.evaluate(input, digestTestContent, previous);
        const fresh = environmentElementResults.evaluate(input, digestTestContent);
        assert.deepEqual(next.faults, []);
        assert.deepEqual(next.state, fresh.state);
        assert.deepEqual(next.placements.map((p) => p.bounds), fresh.placements.map((p) => p.bounds));
        assertMatchesProductionLayout(input, next, { exactKeys: false });
        work.push(next.counts.childSpacesLowered);
        previous = next;
      }
      assert.deepEqual(work, [1, 0, 1, 0, 0]);
    }
  });

  it("separates keyed rotated copies from a child with a registered provider", () => {
    let visits = 0;
    const provider: import("./IEnvironmentKind").IEnvironmentKind<unknown> = {
      lay(builder, id, _body, { frame }) {
        ++visits;
        builder.publish([id], frame);
        return () => {};
      },
    };
    const source: IAutoMovieEnvironmentDeclaration = {
      type: "environment", id: "bay", entries: [massEntry("stand", 2, 0)],
    };
    const common: IEnvironmentInput = {
      scope: [], source, models: { next: new Map() }, key: digestTestContent(source),
      kinds: new Map([["unused", { lay: () => assert.fail("unread provider") }]]),
    };
    for (const count of [4, 8]) {
      const site = (custom: boolean, offset: number): IEnvironmentInput => ({
        scope: [], source: { type: "environment", id: "market", entries: [] }, models: { next: new Map() },
        layouts: Array.from({ length: count }, (_, i) => ({
          path: ["stall", String(i)], iterations: [i],
          input: i === count - 1 && custom ? { ...common, key: undefined, kinds: new Map([["mass", provider]]) } : common,
          frame: { position: { x: i === 1 ? offset : 5 * i, y: 0, z: 1 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        })),
      });
      const cold = environmentElementResults.evaluate(site(true, 5), digestTestContent);
      visits = 0;
      const moved = site(true, 6);
      const current = environmentElementResults.evaluate(moved, digestTestContent, cold);
      const reads = visits;
      const fresh = environmentElementResults.evaluate(moved, digestTestContent);
      assert.deepEqual(current.state, fresh.state);
      assert.deepEqual(current.faults, fresh.faults);
      const restored = site(false, 5);
      const undo = environmentElementResults.evaluate(restored, digestTestContent, current);
      assert.deepEqual(undo.state, environmentElementResults.evaluate(restored, digestTestContent).state);
      assert.deepEqual(undo.placements.map((row) => row.frame.position.x),
        Array.from({ length: count }, (_, i) => 5 * i - 2));
      assert.deepEqual([cold.counts.childSpacesLowered, current.counts.childSpacesLowered, reads], [2, 1, 1]);
      const lit = (custom: boolean): IEnvironmentInput => {
        const input = site(custom, 5);
        return { ...input, source: { ...input.source, lightSets: [{ id: "night", entries: [], image: null }] } };
      };
      const night = environmentElementResults.evaluate(lit(false), digestTestContent);
      const custom = environmentElementResults.evaluate(lit(true), digestTestContent, night);
      const back = environmentElementResults.evaluate(lit(false), digestTestContent, custom);
      assert.equal(custom.placements.length, count - 1);
      assert.deepEqual(custom.state, environmentElementResults.evaluate(lit(true), digestTestContent).state);
      assert.deepEqual(back.state, night.state);
    }
  });

  it("keeps rotated definitions independent across move, paint, rename, light sets and restore", () => {
    for (const n of [4, 8]) for (const distinct of [false, true]) {
      const site = (x: number, color: string, id = "market", lighting = false): IEnvironmentInput => ({
        scope: [], models: { next: new Map() },
        source: { type: "environment", id, entries: [],
          ...(lighting && { lightSets: [{ id: "night", entries: [], image: null }] }) },
        layouts: Array.from({ length: n }, (_, i) => ({
          path: ["bay/%", String(i)], iterations: [i],
          input: {
            scope: [], models: { next: new Map() },
            source: { type: "environment", id: "room",
              entries: [massEntry("stand", distinct ? i : 0, 0, { color: i ? "#334455" : color })] },
          },
          frame: { position: { x: i ? i * 5 : x, y: 0, z: 1 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
        })),
      });
      const start = site(0, "#334455");
      const moved = site(1, "#334455");
      const painted = site(1, "#998877");
      const renamed = site(1, "#998877", "new/%");
      const full = site(1, "#998877", "market", true);
      let prior: environmentElementResults.ISnapshot | undefined;
      const work: number[] = [];
      for (const current of [start, moved, painted, moved, renamed, full, start]) {
        const snapshot = environmentElementResults.evaluate(current, digestTestContent, prior);
        const fresh = environmentElementResults.evaluate(current, digestTestContent);
        assert.deepEqual(snapshot.state, fresh.state);
        assert.deepEqual(snapshot.faults, fresh.faults);
        assert.equal(snapshot.fullKey !== null, current === full);
        assertMatchesProductionLayout(current, snapshot);
        work.push(snapshot.counts.childSpacesLowered);
        prior = snapshot;
      }
      assert.deepEqual(work.slice(0, 4), [distinct ? n : 1, 0, 0, 0]);
    }
  });

  it("shares rooms with a releasable panel and rebuilds only the one whose panel changes", () => {
    const wing = (width: number): IEnvironmentInput => {
      const input = makeHouseInput(1);
      const [house] = input.source.entries;
      assert.ok(house?.type === "place" && house.content.type === "building");
      const [level] = house.content.levels;
      return { ...input, source: { ...input.source, entries: [{ ...house, content: { ...house.content, levels: [{ ...level!,
        walls: [{ from: "room_0", to: null, edge: { from: { x: 4, z: 0 }, to: { x: 0, z: 0 } }, releases: [{
          id: "panel/%", outline: [{ x: 1, y: 0.5 }, { x: 1 + width, y: 0.5 }, { x: 1 + width, y: 1.5 }, { x: 1, y: 1.5 }],
        }] }] }] } }] } };
    };
    for (const n of [4, 8]) {
      const site = (moved: number, width: number): IEnvironmentInput => ({
        scope: [], models: { next: new Map() }, source: { type: "environment", id: "row", entries: [] },
        layouts: Array.from({ length: n }, (_, i) => ({
          path: ["bay", String(i)], iterations: [i], input: wing(i === 1 ? width : 1),
          frame: { position: { x: i ? i * 9 : moved, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        })),
      });
      const work: number[] = [];
      let prior: environmentElementResults.ISnapshot | undefined;
      for (const input of [site(0, 1), site(1, 1), site(1, 2), site(1, 1)]) {
        const next = environmentElementResults.evaluate(input, digestTestContent, prior);
        assert.deepEqual(next.faults, []);
        assertMatchesProductionLayout(input, next, { exactKeys: false });
        const panels = next.placements.filter((p) => p.path.at(-1) === "panel/%").map((p) => p.id);
        assert.equal(new Set(panels).size, n);
        for (const id of panels) {
          assert.equal(next.state.drawings.filter((d) => d.placement === id).length, 1);
          assert.equal(next.state.collisions.filter((s) => s.entryId === id).length, 1);
        }
        work.push(next.counts.childSpacesLowered);
        prior = next;
      }
      assert.deepEqual(work, [1, 0, 1, 0]);
    }
  });

  it("preserves both distinct entries under a repeated child path", () => {
    const site: IEnvironmentInput = {
      scope: [], source: { type: "environment", id: "market", entries: [] }, models: { next: new Map() },
      layouts: ["a", "b", "a"].map((id) => ({
        path: ["aisle"], input: {
          scope: [], models: { next: new Map() }, source: { type: "environment", id, entries: [massEntry(id, 0, 0)] },
        },
      })),
    };
    const distinct = { ...site, layouts: site.layouts!.slice(0, 2) };
    const initial = environmentElementResults.evaluate(distinct, digestTestContent);
    assertMatchesProductionLayout(distinct, initial);
    const duplicate = environmentElementResults.evaluate(site, digestTestContent, initial);
    assertMatchesProductionLayout(site, duplicate);
    assert.equal(duplicate.faults.length, 1);
    assert.deepEqual(environmentElementResults.evaluate(distinct, digestTestContent, duplicate).state, initial.state);
  });

  it("keeps repeated diagnostics and rejected occurrence frames independent", () => {
    const child = (height: number, seed: number): IEnvironmentInput => {
      const entry = massEntry("lot/%", 0, 0);
      assert.ok(entry.type === "place" && entry.content.type === "mass");
      return { models: { next: new Map() }, scope: [], source: {
        type: "environment", id: "hall", seed,
        entries: [{ ...entry, content: { ...entry.content, height } }],
      } };
    };
    const shared = child(1, 2);
    const site = (second: IEnvironmentInput): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [] },
      layouts: [shared, second, shared, child(1, 3), shared].map((input, i) => ({
        path: [String(i)], input,
        ...(i === 4 && { frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } }),
      })),
    });
    const valid = site(shared);
    const cold = environmentElementResults.evaluate(valid, digestTestContent);
    assertMatchesProductionLayout(valid, cold);
    const invalid = site(child(-1, 2));
    const edit = environmentElementResults.evaluate(invalid, digestTestContent, cold);
    assertMatchesProductionLayout(invalid, edit);
    assert.equal(edit.faults.length, 1);
    assert.deepEqual(edit.faults[0]!.segments.slice(0, 3), ["space", "1", "layout"]);
    assert.equal(edit.counts.childSpacesLowered, 1);
    assert.deepEqual(environmentElementResults.evaluate(valid, digestTestContent, edit).state, cold.state);
    assert.equal(cold.counts.childSpacesLowered, 3);
  });

  it("retains authored finishes under a building repaint", () => {
    const building = (color: string, x: number): IEnvironmentInput => {
      const input = makeHouseInput(1);
      const entry = input.source.entries[0]!;
      assert.ok(entry.type === "place" && entry.content.type === "building");
      return { ...input, source: { ...input.source, entries: [{
        ...entry, place: { offset: { x, y: 0, z: 0 } },
        content: { ...entry.content, finish: { color }, floor: { color: "#918575", roughness: 1 } },
      }] } };
    };
    const original = building("#918575", 0);
    const red = environmentElementResults.evaluate(original, digestTestContent);
    const green = building("#00ff00", 0);
    const paint = environmentElementResults.evaluate(green, digestTestContent, red);
    assert.equal(paint.counts.elementsLowered, 0);
    assert.equal(paint.counts.collisionsEvaluated, 0);
    assert.equal(paint.counts.supportsEvaluated, 0);
    assert.equal(paint.counts.routesEvaluated, 0);
    const palette = (snapshot: environmentElementResults.ISnapshot) =>
      snapshot.state.drawings.map(({ model }) => [model.id, model.materials]);
    assert.deepEqual(palette(paint), palette(environmentElementResults.evaluate(green, digestTestContent)));
    const moved = building("#00ff00", 3);
    const next = environmentElementResults.evaluate(moved, digestTestContent, paint);
    assert.deepEqual(palette(next), palette(environmentElementResults.evaluate(moved, digestTestContent)));
    assert.deepEqual(palette(environmentElementResults.evaluate(original, digestTestContent, paint)), palette(red));
    assertMatchesProductionLayout(original, red);
  });

  it("invalidates a retained route when only the nested traversal declaration changes", () => {
    const route = (direction: "forward" | "backward"): IEnvironmentInput => ({
      scope: [], models: { next: new Map() },
      source: { type: "environment", id: "yard", entries: [massEntry("a", 0, 0), massEntry("b", 1, 0)] },
      spaceLinks: [{ id: "walk", from: ["a"], to: ["b"], direction }],
    });
    const before = environmentElementResults.evaluate(route("forward"), digestTestContent);
    const fresh = environmentElementResults.evaluate(route("backward"), digestTestContent);
    assert.notDeepEqual(fresh.state.links, before.state.links);
    const edited = environmentElementResults.evaluate(route("backward"), digestTestContent, before);
    assert.deepEqual(edited.state.links, fresh.state.links);
    assert.deepEqual(environmentElementResults.evaluate(route("forward"), digestTestContent, edited).state.links, before.state.links);
  });

  it("orders frame, child, placement and construction findings like one complete layout", () => {
    const site = (root: number, by: string | undefined, height: number): IEnvironmentInput => {
      const bad = massEntry("sunk", 9, 0);
      assert.ok(bad.type === "place" && bad.content.type === "mass");
      return {
        scope: [], models: { next: new Map() }, unavailable: ["asked"],
        source: {
          type: "environment", id: "yard", frame: { position: { x: 0, y: 0, z: 0 }, rotation: yaw(0, root) },
          entries: [
            massEntry("a", 0, 0, by === undefined ? {} : { by: [by] }),
            massEntry("a", 1, 0),
            massEntry("b", 3, 0, { on: ["nowhere"] }),
            massEntry("c", 6, 0, { on: ["a", "absent"] }),
            { ...bad, id: "cellar", content: { ...bad.content, height: 1, hollows: [["void"]] } },
            massEntry("early", 0, 5, { on: ["late"], by: ["gone"] }),
            { ...bad, content: { ...bad.content, height } },
            massEntry("late", 0, 5, { on: ["sunk"], by: ["lost"] }),
            { type: "place", id: "asked", content: { type: "object",
              model: { type: "reference", target: "model", id: "pending" } } },
            massEntry("waiting", 0, 8, { on: ["asked"] }),
          ],
        },
        layouts: [{
          path: ["hut"], frame: { position: { x: 0, y: 0, z: 9 }, rotation: yaw(90, 2) },
          input: {
            scope: [], models: { next: new Map() },
            source: { type: "environment", id: "hut", entries: [{ ...bad, content: { ...bad.content, height: -1 } }] },
          },
        }],
      };
    };
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const input of [site(2, "missing", -1), site(2, "missing", -1), site(1, "missing", 1),
      site(1, undefined, -1), site(2, "missing", -1)]) {
      assertMatchesProductionLayout(input, environmentElementResults.evaluate(input, digestTestContent));
      previous = environmentElementResults.evaluate(input, digestTestContent, previous);
      assertMatchesProductionLayout(input, previous);
      assert.ok(previous.faults.length >= 4);
    }
  });

  it("tells of entries that wait for each other and recovers from it", () => {
    const site = (on: string | undefined): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
        massEntry("a", 0, 0, on === undefined ? {} : { on: [on] }), massEntry("b", 3, 0, { on: ["a"] }),
        massEntry("c", 6, 0, { on: ["b"] }),
      ] },
    });
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const on of [undefined, "a", "c", undefined]) {
      previous = environmentElementResults.evaluate(site(on), digestTestContent, previous);
      assertMatchesProductionLayout(site(on), previous);
      assert.equal(previous.faults.length > 0, on !== undefined);
    }
  });

  it("keeps the current openings beside a passage that did not change", () => {
    const house = saloonSpace("house").layout.entries[0]!;
    assert.ok(house.type === "place");
    const site = (x: number): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [
        massEntry("a", 0, -20), massEntry("b", 9, -20), { ...house, place: { offset: { x, y: 0, z: 0 } } },
        { type: "connect", id: "walk", content: { type: "passage", from: ["a"], to: ["b"], width: 1,
          finish: { color: "#777777" }, form: { type: "bridge", thickness: 0.1 } } },
      ] },
    });
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const x of [0, 4, 0]) {
      previous = environmentElementResults.evaluate(site(x), digestTestContent, previous);
      assert.ok(previous.state.fixtures.next.size > 0 && previous.state.links.length > 0);
      assertMatchesProductionLayout(site(x), previous, { exactKeys: false });
    }
    assert.equal(previous!.counts.elementsLowered, 0);
  });

  it("turns the way of a one-way passage with its room", () => {
    const court: IEnvironmentInput = {
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "court", entries: [
        massEntry("a", 0, 0), massEntry("b", 1, 7),
        { type: "connect", id: "ride", content: { type: "passage", from: ["a"], to: ["b"], width: 1,
          direction: "from-to", finish: { color: "#777777" }, form: { type: "bridge", thickness: 0.1 } } },
      ] },
    };
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const degrees of [0, 90, 200]) {
      const input: IEnvironmentInput = {
        scope: [], models: { next: new Map() }, source: { type: "environment", id: "town", entries: [] },
        layouts: [{ path: ["court"], input: court, frame: { position: { x: 3, y: 1, z: 2 }, rotation: yaw(degrees) } }],
      };
      previous = environmentElementResults.evaluate(input, digestTestContent, previous);
      assert.ok(previous.patches.some((patch) => patch.onward));
      assertMatchesProductionLayout(input, previous, { exactKeys: false });
    }
    assert.equal(previous!.counts.childSpacesLowered, 0);
  });

  it("projects raised and turned rooms, planes, faces and furniture like a layout built in place", () => {
    const chair = { type: "reference", target: "model", id: "stool" } as const;
    const models: IEnvironmentInput["models"] = { next: new Map() };
    pathNode(models, placedModelPath("seats", chair)).value = makeObjectModel(0.5, "oak");
    const { layout: source } = saloonSpace("wing", {
      entries: [{ type: "place", id: "seats", content: {
        type: "furnishing", room: { type: "room", room: ["wing", "ground", "hall"] },
        rows: [{ id: "row", keys: ["a", "b"], wall: "-z", gap: 0.2,
          pieces: [{ id: "stool", model: chair, relation: { type: "at", at: { x: 0, z: 0 } } }] }],
      } }],
    });
    const covered: IEnvironmentInput = { scope: [], models, source };
    const roofless: IEnvironmentInput = {
      scope: [], models: { next: new Map() }, source: saloonSpace("court", { level: { open: true } }).layout,
    };
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const wing of [covered, roofless])
    for (const [degrees, y] of [[0, 0], [30, 2.5], [90, -1], [217, 4]] as const) {
      const input: IEnvironmentInput = {
        scope: [], models: { next: new Map() }, source: {
          type: "environment", id: "hill", entries: [],
          frame: { position: { x: 2, y: 1, z: -3 }, rotation: yaw(15) },
        },
        layouts: [0, 1].map((i) => ({
          path: ["row", String(i)], input: wing,
          frame: { position: { x: 12 * i, y, z: i }, rotation: yaw(degrees * (i + 1)) },
        })),
      };
      previous = environmentElementResults.evaluate(input, digestTestContent, previous);
      assert.deepEqual(previous.faults, []);
      assert.ok(previous.state.rooms.length && previous.state.layers.length && previous.state.portals.length);
      assert.equal(previous.state.rooms.some((room) => room.openSides?.length), wing === roofless);
      assertMatchesProductionLayout(input, previous, { exactKeys: false });
    }
  });

  it("retains planted prototypes once per publication across independent edits", () => {
    const pine = { type: "reference", target: "model", id: "pine" } as const;
    const site = (x: number): IEnvironmentInput => {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      const { publication, ...rest } = makeObjectModel(0.6, "pine");
      const model = { ...rest, publication: { ...publication, model: {
        ...publication.model, parts: [{ id: "body" }], dimensions: { dbh: 0.6, height: 1 },
        provenance: { units: { dbh: "m", height: "m" } },
      } } } as unknown as IEnvironmentInput.IModel;
      for (const id of ["east", "west"]) pathNode(models, placedModelPath(id, pine)).value = model;
      return {
        scope: [], models, source: { type: "environment", id: "park", seed: 17, entries: [
          ...["east", "west"].map((id, i): IAutoMovieEnvironmentEntry => ({
            type: "place", id, place: { offset: { x: 40 * i, y: 0, z: 0 } }, content: {
              type: "terrain", width: 20, depth: 20, tolerance: 0.01, finish: { color: "#778899" },
              relief: { type: "plane" },
              plantings: [{ id: "wood", area: { type: "rectangle", x: 2, z: 2, width: 15, depth: 15 },
                spacing: 3, count: 6, species: [{ id: "pine", model: pine, trunk: 0.6 }] }],
            },
          })),
          massEntry("hut", x, -20),
        ] },
      };
    };
    let previous: environmentElementResults.ISnapshot | undefined;
    for (const x of [0, 5, 0]) {
      const input = site(x);
      previous = environmentElementResults.evaluate(input, digestTestContent, previous);
      assert.deepEqual(previous.faults.map((fault) => fault.message), []);
      assert.equal(previous.state.instances.length, 2);
      assert.equal(previous.state.instanceModels?.length, 1);
      assertMatchesProductionLayout(input, previous);
    }
  });

  it("shares planted prototypes across repeated child layouts and qualifies instance paths", () => {
    const pine = { type: "reference", target: "model", id: "pine" } as const;
    const child = (): IEnvironmentInput => {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      const { publication, ...rest } = makeObjectModel(0.6, "pine");
      const model = {
        ...rest,
        publication: {
          ...publication,
          model: {
            ...publication.model,
            parts: [{ id: "body" }],
            dimensions: { dbh: 0.6, height: 1 },
            provenance: { units: { dbh: "m", height: "m" } },
          },
        },
      } as unknown as IEnvironmentInput.IModel;
      pathNode(models, placedModelPath("land", pine)).value = model;
      return {
        scope: [], models,
        source: {
          type: "environment", id: "grove", seed: 17,
          entries: [{
            type: "place", id: "land",
            content: {
              type: "terrain", width: 20, depth: 20, tolerance: 0.01, finish: { color: "#778899" },
              relief: { type: "plane" },
              plantings: [{
                id: "wood", area: { type: "rectangle", x: 2, z: 2, width: 15, depth: 15 },
                spacing: 3, count: 4, species: [{ id: "pine", model: pine, trunk: 0.6 }],
              }],
            },
          }],
        },
      };
    };
    const input: IEnvironmentInput = {
      scope: [], models: { next: new Map() },
      source: { type: "environment", id: "park", seed: 17, entries: [] },
      layouts: [0, 1].map((i) => ({
        path: ["row", String(i)],
        input: child(),
        frame: { position: { x: 40 * i, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      })),
    };
    const snapshot = environmentElementResults.evaluate(input, digestTestContent);
    assert.deepEqual(snapshot.faults.map((fault) => fault.message), []);
    assert.equal(snapshot.state.instances.length, 2);
    assert.equal(snapshot.state.instanceModels?.length, 1);
    assert.deepEqual(snapshot.state.instances.map((set) => set.path.join("/")), [
      "row/0/land/plantings/wood", "row/1/land/plantings/wood",
    ]);
    const keys = snapshot.state.instanceModels!.map(({ key }) => key);
    assert.equal(new Set(keys).size, 1);
    for (const set of snapshot.state.instances) {
      assert.equal(set.prototypes.length, 1);
      assert.equal(set.prototypes[0]!.model.key, keys[0]);
      assert.ok(set.transforms.length > 0);
      for (const transform of set.transforms) assert.equal(transform.prototype, set.prototypes[0]!.id);
    }
    assertMatchesProductionLayout(input, snapshot);
  });

  it("lays names together when one placement path runs through another", () => {
    const { layout: source } = saloonSpace("site");
    const building = source.entries[0]!;
    const room = (id: string): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "inner", entries: [massEntry(id, 1, 1)] },
    });
    const site = (id: string): IEnvironmentInput => ({
      scope: [], models: { next: new Map() }, source: { type: "environment", id: "yard", entries: [building] },
      layouts: [{ path: ["wing", "ground"], input: room(id) }],
    });
    // The building publishes an anchor under the literal path of its room.
    const clear = environmentElementResults.evaluate(site("shelf"), digestTestContent);
    assertMatchesProductionLayout(site("shelf"), clear);
    const crossed = environmentElementResults.evaluate(site("hall"), digestTestContent, clear);
    assert.ok(crossed.faults.length > 0);
    assertMatchesProductionLayout(site("hall"), crossed);
    const undo = environmentElementResults.evaluate(site("shelf"), digestTestContent, crossed);
    assert.deepEqual(undo.state, clear.state);
  });

  it("keeps unrelated rooms lowered when the parent needs one complete layout", () => {
    const edits: number[][] = [];
    const colds: number[][] = [];
    for (const n of [4, 8]) for (const distinct of [false, true]) {
      const site = (width: number, night: number, bench: number): IEnvironmentInput => {
        const rooms = Array.from({ length: n }, (_, i): IEnvironmentInput => {
          const input = makeHouseInput(2);
          const [entry] = input.source.entries;
          assert.ok(entry?.type === "place" && entry.content.type === "building");
          return { ...input, source: { ...input.source, entries: [{ ...entry, content: {
            ...entry.content, wallThickness: i === 0 ? width : distinct ? 0.2 + i / 100 : 0.2,
          } }] } };
        });
        return {
          scope: [], models: { next: new Map() },
          source: { type: "environment", id: "town", entries: [massEntry("a", 0, -9), massEntry("b", 3, -9)],
            lightSets: Array.from({ length: night }, (_, i) => ({ id: `night-${i}`, entries: [], image: null })) },
          spaceLinks: [{ id: "walk", from: ["a"], to: ["b"], direction: "forward" }],
          parts: [{ path: ["bench"], frame: { position: { x: bench, y: 0, z: -5 }, rotation: yaw(0) },
            model: makeObjectModel(1, "bench"), opening: false }],
          layouts: rooms.map((input, i) => ({
            path: ["block", String(i)], iterations: [i], input,
            frame: { position: { x: 10 * i, y: 0, z: 0 }, rotation: yaw(180) },
          })),
        };
      };
      const steps = [site(0.2, 1, 0), site(0.2, 2, 0), site(0.2, 2, 3), site(0.3, 2, 3), site(0.2, 1, 0)];
      let previous: environmentElementResults.ISnapshot | undefined;
      const work: number[] = [];
      const first = environmentElementResults.evaluate(steps[0]!, digestTestContent);
      const original = structuredClone(first.state);
      const built = ({ counts }: environmentElementResults.ISnapshot): number[] =>
        [counts.collisionsEvaluated, counts.supportsEvaluated, counts.appearancesEvaluated];
      for (const input of steps) {
        previous = environmentElementResults.evaluate(input, digestTestContent, previous ?? first);
        assertMatchesProductionLayout(input, previous, { exactKeys: false });
        const fresh = environmentElementResults.evaluate(input, digestTestContent);
        assert.deepEqual(previous.state, fresh.state);
        work.push(previous.counts.childSpacesLowered);
        if (input === steps[3] && distinct) {
          edits.push(built(previous));
          colds.push(built(fresh));
        }
      }
      assert.deepEqual([first.counts.childSpacesLowered, ...work], [distinct ? n : 1, 0, 0, 0, 1, distinct ? 1 : 0]);
      assert.deepEqual(previous!.state, original);
      assert.deepEqual(first.state, original);
    }
    // One edited room builds as many solids, supports and drawings among 4 rooms as among 8. A fresh layout builds all.
    assert.deepEqual(edits[0], edits[1]);
    for (const [i, count] of edits[0]!.entries()) assert.ok(colds[1]![i]! - colds[0]![i]! >= 4 * (count - 3), `${colds} ${edits}`);
  });

  it("rebuilds only the posed room in a complete layout and keeps its controls current", () => {
    const door = { type: "reference", target: "model", id: "gate" } as const;
    const still = makeObjectModel(1, "gate");
    const gate: IEnvironmentInput.IModel = {
      ...still,
      joints: [{ id: "swing", parent: null, axes: [{ direction: { x: 0, y: 1, z: 0 }, unit: "deg", home: 0 }],
        rest: { translation: { x: 0, y: 0, z: 0 }, rotation: yaw(0) } }] as unknown as IEnvironmentInput.IModel["joints"],
      controls: { open: "swing" },
    };
    for (const n of [8, 16]) {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("gate", door)).value = gate;
      const yard: IEnvironmentInput = { scope: [], models, source: { type: "environment", id: "yard", entries: [
        { type: "place", id: "gate", content: { type: "object", model: door } },
      ] } };
      const site = (angle: number): IEnvironmentInput => ({
        scope: [], models: { next: new Map() },
        source: { type: "environment", id: "farm", entries: [massEntry("a", 0, -9), massEntry("b", 3, -9)] },
        spaceLinks: [{ id: "pass", from: ["a"], to: ["b"], direction: "both", control: ["pen", "gate", "open"] }],
        layouts: Array.from({ length: n + 1 }, (_, i) => i === 0
          ? { path: ["pen"], input: yard }
          : { path: ["shed", String(i)], input: makeHouseInput(i),
              frame: { position: { x: 100 * i, y: 0, z: 0 }, rotation: yaw(0) } }),
        ...(angle && { postures: new Map([["farm/pen/gate", { sample: {
          state: { swing: [angle] }, parts: gate.scene.parts, affordances: gate.scene.affordances ?? [],
        } as unknown as IEnvironmentInput.IPosture["sample"] }]]) }),
      });
      let previous: environmentElementResults.ISnapshot | undefined;
      const work: number[] = [];
      for (const angle of [0, 30, 60, 0]) {
        const input = site(angle);
        previous = environmentElementResults.evaluate(input, digestTestContent, previous);
        assert.deepEqual(previous.faults, []);
        assertMatchesProductionLayout(input, previous, { exactKeys: false });
        assert.equal(previous.state.links.at(-1)!.fixtureId, "farm/pen/gate/open");
        work.push(previous.counts.childSpacesLowered);
      }
      assert.deepEqual(work, [n + 1, 1, 1, 1]);
    }
  });

  it("lowers one element after one edit", () => {
    // 1. GV32 baseline vs incremental element results at N = 20 and N = 40 masses.
    for (const count of [20, 40]) {
      const makeEntries = (movedX: number): IAutoMovieEnvironmentEntry[] =>
        Array.from({ length: count }, (_, i) =>
          massEntry(`m_${i}`, i === 0 ? movedX : i * 3, 0),
        );

      // Baseline GV32 measurement: monolithic environmentLayout lowers all N entries after 1 edit.
      let baselineReads: number = 0;
      const watchedEntries = makeEntries(1).map((entry) => {
        const rawContent = entry.content;
        return Object.defineProperty({ ...entry }, "content", {
          enumerable: true,
          get: () => {
            ++baselineReads;
            return rawContent;
          },
        }) as IAutoMovieEnvironmentEntry;
      });
      const baselineState = environmentLayout(
        {
          scope: [],
          models: { next: new Map() },
          source: { type: "environment", id: "market", entries: watchedEntries },
        },
        digestTestContent,
        () => {},
      );
      assert.equal(baselineState.layout.placements.length, count);
      assert.ok(baselineReads >= count, `Expected GV32 baseline >= ${count} reads, got ${baselineReads}`);

      // Incremental D14 evaluation: cold pass lowers N elements, then 1 mass move evaluates 1 frame and 0 other elements.
      const inputInitial: IEnvironmentInput = {
        scope: [],
        models: { next: new Map() },
        source: { type: "environment", id: "market", entries: makeEntries(0) },
      };
      const first = environmentElementResults.evaluate(inputInitial, digestTestContent);
      assert.equal(first.counts.elementsLowered, count);
      assert.equal(first.placements.length, count);
      assertMatchesProductionLayout(inputInitial, first);

      // Move 1 mass among N: 1 frame evaluated, 0 other elements lowered.
      const inputMoved: IEnvironmentInput = {
        scope: [],
        models: { next: new Map() },
        source: { type: "environment", id: "market", entries: makeEntries(1.25) },
      };
      const moved = environmentElementResults.evaluate(inputMoved, digestTestContent, first);
      assert.equal(moved.counts.framesEvaluated, 1);
      assert.equal(moved.counts.elementsLowered, 0);
      assert.equal(moved.counts.collisionsEvaluated, 0);
      assert.equal(moved.counts.supportsEvaluated, 0);
      assert.equal(moved.counts.routesEvaluated, 0);
      assertMatchesProductionLayout(inputMoved, moved);

      // Structurally edit 1 mass (change height): exactly 1 element lowered (at N=20 and at N=40).
      const resizedEntries = makeEntries(1.25).map((entry, idx) =>
        idx === 0 && entry.type === "place" && entry.content.type === "mass"
          ? { ...entry, content: { ...entry.content, height: 2.5 } }
          : entry,
      );
      const inputResized: IEnvironmentInput = {
        scope: [],
        models: { next: new Map() },
        source: { type: "environment", id: "market", entries: resizedEntries },
      };
      const resized = environmentElementResults.evaluate(inputResized, digestTestContent, moved);
      assert.equal(resized.counts.elementsLowered, 1);
      assert.equal(resized.counts.framesEvaluated, 1);
      assertMatchesProductionLayout(inputResized, resized);

      // Overlap check reads only spatial index neighbours, not all N elements.
      const beforeChecks = moved.counts.overlapCandidatesChecked;
      const hits = moved.overlapsOf("market/m_0");
      assert.deepEqual(hits, []);
      assert.ok(moved.counts.overlapCandidatesChecked - beforeChecks <= 2);
    }

    // 2. Move a used house with N = 12 rooms: 1 frame evaluated; 0 rooms, walls, or routes inside evaluated.
    const houseInput = makeHouseInput(12);
    const street0 = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: { type: "environment", id: "street", entries: [] },
        layouts: [{
          path: ["villa"],
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          input: houseInput,
        }],
      },
      digestTestContent,
    );
    assert.equal(street0.counts.childSpacesLowered, 1);
    assert.equal(street0.spaces.length, 12);

    const street1 = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: { type: "environment", id: "street", entries: [] },
        layouts: [{
          path: ["villa"],
          frame: { position: { x: 15, y: 0, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          input: houseInput,
        }],
      },
      digestTestContent,
      street0,
    );
    assert.equal(street1.counts.framesEvaluated, 1);
    assert.equal(street1.counts.childSpacesLowered, 0);
    assert.equal(street1.counts.collisionsEvaluated, 0);
    assert.equal(street1.counts.supportsEvaluated, 0);
    assert.equal(street1.counts.routesEvaluated, 0);
    assert.equal(street1.spaces.length, 12);
    assert.ok(Math.abs(street1.anchors[0]!.frame.position.x - 15) <= 1e-12);

    // 3. Repaint -> move -> warm -> undo vs fresh production layout (including full drawings & zero geometry lowering).
    const paint0Input: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "yard",
        entries: [massEntry("crate", 0, 0, { color: "#112233" }), massEntry("other", 5, 0)],
      },
    };
    const paint0 = environmentElementResults.evaluate(paint0Input, digestTestContent);
    assertMatchesProductionLayout(paint0Input, paint0);

    const paint1Input: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "yard",
        entries: [massEntry("crate", 0, 0, { color: "#ffaa00" }), massEntry("other", 5, 0)],
      },
    };
    const paint1 = environmentElementResults.evaluate(paint1Input, digestTestContent, paint0);
    assert.equal(paint1.counts.framesEvaluated, 0);
    assert.equal(paint1.counts.elementsLowered, 0);
    assert.equal(paint1.counts.collisionsEvaluated, 0);
    assert.equal(paint1.counts.supportsEvaluated, 0);
    assert.equal(paint1.counts.routesEvaluated, 0);
    assert.equal(paint1.counts.appearancesEvaluated, 1);
    assertMatchesProductionLayout(paint1Input, paint1);

    // Now move the repainted crate: MUST retain #ffaa00 (never restore stale #112233!) and lower 0 geometry.
    const paintMovedInput: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "yard",
        entries: [massEntry("crate", 2.5, 1, { color: "#ffaa00" }), massEntry("other", 5, 0)],
      },
    };
    const paintMoved = environmentElementResults.evaluate(paintMovedInput, digestTestContent, paint1);
    assert.equal(paintMoved.counts.framesEvaluated, 1);
    assert.equal(paintMoved.counts.elementsLowered, 0);
    assert.deepEqual(
      paintMoved.drawings[0]!.model.materials[0]!.baseColor,
      paint1.drawings[0]!.model.materials[0]!.baseColor,
    );
    assertMatchesProductionLayout(paintMovedInput, paintMoved);

    // Warm repeat: 0 work, exact match.
    const paintWarm = environmentElementResults.evaluate(paintMovedInput, digestTestContent, paintMoved);
    assert.equal(paintWarm.counts.framesEvaluated, 0);
    assert.equal(paintWarm.counts.elementsLowered, 0);
    assert.equal(paintWarm.counts.appearancesEvaluated, 0);
    assertMatchesProductionLayout(paintMovedInput, paintWarm);

    // Undo back to paint0: exact parity with fresh production layout.
    const paintUndoMove = environmentElementResults.evaluate(paint1Input, digestTestContent, paintWarm);
    assert.equal(paintUndoMove.counts.elementsLowered, 0);
    assertMatchesProductionLayout(paint1Input, paintUndoMove);
    const paintUndo = environmentElementResults.evaluate(paint0Input, digestTestContent, paintUndoMove);
    assert.equal(paintUndo.counts.elementsLowered, 0);
    assertMatchesProductionLayout(paint0Input, paintUndo);

    // 4. Removing `place.by` and editing referenced model inputs with unchanged `source`.
    const modelRef = { type: "reference", target: "model", id: "crate-model" } as const;
    const makeObjectInput = (
      withBy: boolean,
      modelWidth: number,
    ): IEnvironmentInput => {
      const models: IEnvironmentInput["models"] = { next: new Map() };
      pathNode(models, placedModelPath("obj", modelRef)).value = makeObjectModel(modelWidth, "v1");
      return {
        scope: [],
        models,
        source: {
          type: "environment",
          id: "depot",
          entries: [
            {
              type: "place",
              id: "obj",
              place: {
                offset: { x: 4, y: 0, z: 0 },
                ...(withBy ? { by: ["seat"] } : {}),
              },
              content: { type: "object", model: modelRef },
            },
            massEntry("fixed", 10, 0),
          ],
        },
      };
    };
    const objWithByInput = makeObjectInput(true, 2);
    const objWithBy = environmentElementResults.evaluate(objWithByInput, digestTestContent);
    assertMatchesProductionLayout(objWithByInput, objWithBy);
    // Placed by seat at x = 1 in local model -> model frame stands at x = 4 - 1 = 3.
    assert.ok(Math.abs(objWithBy.placements[0]!.frame.position.x - 3) <= 1e-12);

    // Removing `place.by` MUST re-lower obj (not hit Case C!) and move it back to x = 4 while keeping `fixed` cached.
    const objWithoutByInput = makeObjectInput(false, 2);
    const objWithoutBy = environmentElementResults.evaluate(objWithoutByInput, digestTestContent, objWithBy);
    assert.equal(objWithoutBy.counts.elementsLowered, 1);
    assert.ok(Math.abs(objWithoutBy.placements[0]!.frame.position.x - 4) <= 1e-12);
    assertMatchesProductionLayout(objWithoutByInput, objWithoutBy);

    // Editing referenced model resource (width 2 -> 6) with identical `source` MUST re-lower ONLY `obj` (1 element).
    const objWiderModelInput = makeObjectInput(false, 6);
    const objWiderModel = environmentElementResults.evaluate(objWiderModelInput, digestTestContent, objWithoutBy);
    assert.equal(objWiderModel.counts.elementsLowered, 1);
    assert.equal(objWiderModel.placements[0]!.bounds!.max.x - objWiderModel.placements[0]!.bounds!.min.x, 6);
    assertMatchesProductionLayout(objWiderModelInput, objWiderModel);

    // 5. Real production ramp via intermediate `over` stop (`environmentLayout.test.ts:804` counterexample):
    // cold, warm, move `p1` (re-lowers only `p1` + `way`), and undo vs production `environmentLayout`.
    const makeRampInput = (p1Y: number): IEnvironmentInput => {
      const block = {
        type: "mass" as const,
        height: 1,
        finish: { color: "#ffffff" },
        outline: { type: "rectangle" as const, x: 50, z: 50, width: 1, depth: 1 },
      };
      return {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [
            { id: "p0", type: "place", place: { offset: { x: 0, y: 0, z: 0 } }, content: block },
            { id: "p1", type: "place", place: { offset: { x: 0, y: p1Y, z: 6 } }, content: block },
            { id: "p2", type: "place", place: { offset: { x: 6, y: 1, z: 6 } }, content: block },
            {
              id: "way",
              type: "connect",
              content: {
                type: "passage",
                from: ["p0"],
                to: ["p2"],
                over: [{ at: ["p1"] }],
                width: 2,
                form: { type: "ramp", thickness: 0.1 },
                finish: { color: "#ffffff" },
              },
            },
            massEntry("bystander", 25, 25),
          ],
        },
      };
    };
    const rampColdInput = makeRampInput(1);
    const rampCold = environmentElementResults.evaluate(rampColdInput, digestTestContent);
    assert.deepEqual(rampCold.faults, []);
    const rampSample = environmentGround(rampCold.patches, new Set(["yard/way"]));
    assert.ok(Math.abs(rampSample({ spaceId: "yard/way", x: 0, z: 3 })!.height - 0.6) <= 1e-9);
    assertMatchesProductionLayout(rampColdInput, rampCold);

    const rampWarm = environmentElementResults.evaluate(rampColdInput, digestTestContent, rampCold);
    assert.equal(rampWarm.counts.elementsLowered, 0);
    assert.equal(rampWarm.counts.framesEvaluated, 0);
    assertMatchesProductionLayout(rampColdInput, rampWarm);

    // Move intermediate `over` anchor `p1`: `p1` moves rigidly (0 lowerings), `way` re-lowers (1 lowering), `bystander` untouched!
    const rampEditedInput = makeRampInput(1.5);
    const rampEdited = environmentElementResults.evaluate(rampEditedInput, digestTestContent, rampWarm);
    assert.equal(rampEdited.counts.elementsLowered, 1);
    assertMatchesProductionLayout(rampEditedInput, rampEdited);

    // Undo back to p1Y = 1: exact parity with production layout.
    const rampUndo = environmentElementResults.evaluate(rampColdInput, digestTestContent, rampEdited);
    assert.equal(rampUndo.counts.elementsLowered, 1);
    assertMatchesProductionLayout(rampColdInput, rampUndo);

    // 6. Real production failed-`land` dependency counterexample (`environmentLayout.test.ts:422-442`):
    // `block` stays at x = 2 with fault at `block/place/on`, `walk` is left out with fault at `walk/content/from`,
    // both citing `land/content` as `origin`. Verify cold, warm, repair edit, and undo vs production `environmentLayout`.
    const makeFailedLandInput = (landWidth: number): IEnvironmentInput => {
      const finish = { color: "#ffffff" };
      const block = {
        type: "mass" as const,
        finish,
        height: 1,
        outline: { type: "rectangle" as const, x: 0, z: 0, width: 1, depth: 1 },
      };
      return {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [
            {
              id: "land",
              type: "place",
              content: {
                type: "terrain",
                width: landWidth,
                depth: 5,
                tolerance: 0.01,
                finish,
                relief: { type: "plane" },
              },
            },
            { id: "block", type: "place", place: { on: ["land"], offset: { x: 2, y: 0, z: 0 } }, content: block },
            {
              id: "walk",
              type: "connect",
              content: {
                type: "passage",
                from: ["land"],
                to: ["block"],
                width: 1,
                form: { type: "bridge", thickness: 0.2 },
                finish,
              },
            },
            { id: "other", type: "place", content: block },
          ],
        },
      };
    };
    const brokenLandInput = makeFailedLandInput(0);
    const brokenCold = environmentElementResults.evaluate(brokenLandInput, digestTestContent);
    assert.deepEqual(
      brokenCold.faults.map((f) => f.segments),
      [["entries", "land", "content"], ["entries", "block", "place", "on"], ["entries", "walk", "content", "from"]],
    );
    assert.deepEqual(brokenCold.placements.map((p) => p.id), ["yard/block/facade", "yard/other/facade"]);
    assert.deepEqual(brokenCold.placements[0]!.frame.position, { x: 2, y: 0, z: 0 });
    assert.equal(brokenCold.faults[1]!.origin, brokenCold.faults[0]);
    assert.equal(brokenCold.faults[2]!.origin, brokenCold.faults[0]);
    assertMatchesProductionLayout(brokenLandInput, brokenCold);

    // Warm repeat on broken land: 0 elements lowered, identical faults & origins!
    const brokenWarm = environmentElementResults.evaluate(brokenLandInput, digestTestContent, brokenCold);
    assert.equal(brokenWarm.counts.elementsLowered, 0);
    assertMatchesProductionLayout(brokenLandInput, brokenWarm);

    // Repair `land` (width 0 -> 5): `land` and `walk` lower; `other` stays untouched!
    const repairedLandInput = makeFailedLandInput(5);
    const repaired = environmentElementResults.evaluate(repairedLandInput, digestTestContent, brokenWarm);
    assert.deepEqual(repaired.faults, []);
    assert.equal(repaired.counts.elementsLowered, 2);
    assertMatchesProductionLayout(repairedLandInput, repaired);

    // Undo back to broken `land` (width 0): exact parity with cold production layout!
    const brokenUndo = environmentElementResults.evaluate(brokenLandInput, digestTestContent, repaired);
    assert.equal(brokenUndo.counts.elementsLowered, 1);
    assertMatchesProductionLayout(brokenLandInput, brokenUndo);

    // 7. Edit an element after 100 edits elsewhere: equals a fresh production layout with findings in the same order.
    let currentEntries: IAutoMovieEnvironmentEntry[] = Array.from({ length: 20 }, (_, i) =>
      massEntry(`e_${i}`, i * 3, 0),
    );
    let snap = environmentElementResults.evaluate(
      { scope: [], models: { next: new Map() }, source: { type: "environment", id: "lot", entries: currentEntries } },
      digestTestContent,
    );
    for (let step: number = 1; step <= 100; ++step) {
      const idx: number = (step % 19) + 1;
      currentEntries = currentEntries.map((e, i) =>
        i === idx ? massEntry(`e_${i}`, i * 3 + (step % 5) * 0.1, 0) : e,
      );
      snap = environmentElementResults.evaluate(
        { scope: [], models: { next: new Map() }, source: { type: "environment", id: "lot", entries: currentEntries } },
        digestTestContent,
        snap,
      );
    }
    currentEntries = currentEntries.map((e, i) =>
      i === 0 ? massEntry("e_0", 0.5, 0.25, { color: "#44aa88" }) : e,
    );
    const input101: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: { type: "environment", id: "lot", entries: currentEntries },
    };
    const after101 = environmentElementResults.evaluate(input101, digestTestContent, snap);
    assertMatchesProductionLayout(input101, after101);

    // 8. Real part-only environment (`entries: []`, single resolved part): places part, exposes sites,
    // preserves complete `environmentLayout` parity on cold, warm (0 work), and part edit!
    const partOnly0Input: IEnvironmentInput = {
      scope: [],
      models: { next: new Map() },
      source: { type: "environment", id: "stage", entries: [] },
      parts: [{
        path: ["prop_crate"],
        frame: { position: { x: 3, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: makeObjectModel(2, "p1"),
        opening: false,
      }],
    };
    const partOnly0 = environmentElementResults.evaluate(partOnly0Input, digestTestContent);
    assert.deepEqual(partOnly0.placements.map((p) => p.id), ["stage/prop_crate"]);
    assert.deepEqual(
      partOnly0.anchors.map((a) => a.path),
      [["prop_crate"], ["prop_crate", "seat"]],
    );
    assert.ok(Math.abs(partOnly0.anchors[1]!.frame.position.x - 4) <= 1e-12);
    assertMatchesProductionLayout(partOnly0Input, partOnly0);

    const partOnlyWarm = environmentElementResults.evaluate(partOnly0Input, digestTestContent, partOnly0);
    assert.equal(partOnlyWarm.counts.framesEvaluated, 0);
    assert.equal(partOnlyWarm.counts.elementsLowered, 0);
    assertMatchesProductionLayout(partOnly0Input, partOnlyWarm);

    const partOnlyMovedInput: IEnvironmentInput = {
      ...partOnly0Input,
      parts: [{
        ...partOnly0Input.parts![0]!,
        frame: { position: { x: 7, y: 0, z: 2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    };
    const partOnlyMoved = environmentElementResults.evaluate(partOnlyMovedInput, digestTestContent, partOnlyWarm);
    assert.ok(Math.abs(partOnlyMoved.anchors[1]!.frame.position.x - 8) <= 1e-12);
    assertMatchesProductionLayout(partOnlyMovedInput, partOnlyMoved);

    // 9. Nested edit inside child layout (`child.parts` edited while sibling child stays cached):
    // child contentKey MUST detect nested part edits and match production `environmentLayout`!
    const makeNestedChildInput = (partWidth: number, tag: string): IEnvironmentInput => ({
      scope: [],
      models: { next: new Map() },
      source: { type: "environment", id: "campus", entries: [] },
      layouts: [
        {
          path: ["west"],
          frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          input: {
            scope: [],
            models: { next: new Map() },
            source: { type: "environment", id: "west-space", entries: [] },
            parts: [{
              path: ["bench"],
              frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
              model: makeObjectModel(partWidth, tag),
              opening: false,
            }],
          },
        },
        {
          path: ["east"],
          frame: { position: { x: 20, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          input: makeHouseInput(4),
        },
      ],
    });
    const nested0Input = makeNestedChildInput(2, "n1");
    const nested0 = environmentElementResults.evaluate(nested0Input, digestTestContent);
    assert.equal(nested0.counts.childSpacesLowered, 2);
    assertMatchesProductionLayout(nested0Input, nested0, { exactKeys: false });

    // Edit nested part inside `west` (width 2 -> 5): ONLY `west` re-lowers (1 child space), `east` untouched!
    const nested1Input = makeNestedChildInput(5, "n2");
    const nested1 = environmentElementResults.evaluate(nested1Input, digestTestContent, nested0);
    assert.equal(nested1.counts.childSpacesLowered, 1);
    const westBench = nested1.placements.find((p) => p.id === "campus/west/bench")!;
    assert.equal(westBench.bounds!.max.x - westBench.bounds!.min.x, 5);
    assertMatchesProductionLayout(nested1Input, nested1, { exactKeys: false });

    // 10. Rigid move of a child with nested parts (`isWorldState: true`): local part at x = 1,
    // child frame moves x = 3 -> x = 7: warm MUST place part at x = 8 (never double-projected to 11!)
    // and match complete cold production `environmentLayout` (including exact worldKey & layout.key).
    const makeMovingPartChild = (childX: number): IEnvironmentInput => ({
      scope: [],
      models: { next: new Map() },
      source: { type: "environment", id: "hall", entries: [] },
      layouts: [{
        path: ["wing"],
        frame: { position: { x: childX, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        input: {
          scope: [],
          models: { next: new Map() },
          source: { type: "environment", id: "wing-space", entries: [] },
          parts: [{
            path: ["bench"],
            frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            model: makeObjectModel(2, "wing-bench"),
            opening: false,
          }],
        },
      }],
    });
    const wingAt3Input = makeMovingPartChild(3);
    const wingAt3 = environmentElementResults.evaluate(wingAt3Input, digestTestContent);
    assert.equal(wingAt3.placements[0]!.frame.position.x, 4);
    assertMatchesProductionLayout(wingAt3Input, wingAt3);

    const wingAt7Input = makeMovingPartChild(7);
    const wingAt7 = environmentElementResults.evaluate(wingAt7Input, digestTestContent, wingAt3);
    assert.equal(wingAt7.placements[0]!.frame.position.x, 8);
    assertMatchesProductionLayout(wingAt7Input, wingAt7);
  });

  it("isolates extension content finish inside structural keys while keeping built-in visual repaint fast", () => {
    // 1. Registered extension kind whose `finish` carries both `color` and an extra structural field:
    //    changing either field MUST invalidate and match a cold evaluation of the changed extension.
    interface IBeaconBody {
      readonly type: "beacon";
      readonly finish: { readonly color: string; readonly height: number };
    }
    const beaconKind = {
      lay: (
        builder: Parameters<NonNullable<import("./IEnvironmentKind").IEnvironmentKind<IBeaconBody>["lay"]>>[0],
        id: string,
        body: IBeaconBody,
        context: { readonly frame: import("@automovie/interface").IAutoMovieRigidTransform },
      ) => {
        const key: string = builder.qualify([id]);
        builder.publish([id], context.frame);
        return () => {
          builder.record({
            id: key,
            entryId: id,
            frame: context.frame,
            path: [id],
            iterations: [],
            model: null,
            bounds: {
              min: { x: context.frame.position.x - 0.5, y: 0, z: context.frame.position.z - 0.5 },
              max: { x: context.frame.position.x + 0.5, y: body.finish.height, z: context.frame.position.z + 0.5 },
            },
            anchored: true,
            anchoredParts: [],
          });
        };
      },
    };
    const kinds = new Map([["beacon", beaconKind as unknown as import("./IEnvironmentKind").IEnvironmentKind<unknown>]]);
    const makeBeaconInput = (color: string, height: number): IEnvironmentInput => ({
      scope: [],
      models: { next: new Map() },
      kinds,
      source: {
        type: "environment",
        id: "harbor",
        entries: [{
          type: "place",
          id: "tower",
          content: { type: "beacon", finish: { color, height } } as unknown as Extract<
            IEnvironmentInput["source"]["entries"][number],
            { readonly type: "place" }
          >["content"],
        }],
      },
    });
    const ext0 = environmentElementResults.evaluate(makeBeaconInput("#112233", 2), digestTestContent);
    const ext1Input = makeBeaconInput("#112233", 5);
    const ext1Warm = environmentElementResults.evaluate(ext1Input, digestTestContent, ext0);
    const ext1Cold = environmentElementResults.evaluate(ext1Input, digestTestContent);
    assert.equal(ext1Warm.placements[0]!.bounds!.max.y, 5);
    assert.deepEqual(ext1Warm.state, ext1Cold.state);
    assert.equal(ext1Warm.counts.elementsLowered, 1);

    // 2. Built-in `mass` carrying an unrecognized extra field on `finish`:
    //    must keep that unrecognized field in `structuralKey` (never discarded as visual-only).
    const makeTaggedMass = (color: string, extraTag: string): IEnvironmentInput => ({
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "yard",
        entries: [{
          type: "place",
          id: "pad",
          content: {
            type: "mass",
            height: 1,
            outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 },
            finish: { color, customTag: extraTag } as unknown as import("@automovie/interface").IAutoMovieEnvironmentFinish,
          },
        }],
      },
    });
    const tag0 = environmentElementResults.evaluate(makeTaggedMass("#aaaaaa", "v1"), digestTestContent);
    const tag1 = environmentElementResults.evaluate(makeTaggedMass("#aaaaaa", "v2"), digestTestContent, tag0);
    assert.equal(tag1.counts.elementsLowered, 1, "unrecognized finish field change must invalidate structuralKey");
    assert.notEqual(tag0.elements.get("pad")!.structuralKey, tag1.elements.get("pad")!.structuralKey);

    // 3. Control: standard built-in `mass` finish.color repaint still hits Case B (0 elementsLowered).
    const makePlainMass = (color: string): IEnvironmentInput => ({
      scope: [],
      models: { next: new Map() },
      source: {
        type: "environment",
        id: "yard",
        entries: [{
          type: "place",
          id: "pad",
          content: {
            type: "mass",
            height: 1,
            outline: { type: "rectangle", x: 0, z: 0, width: 2, depth: 2 },
            finish: { color },
          },
        }],
      },
    });
    const plain0 = environmentElementResults.evaluate(makePlainMass("#aaaaaa"), digestTestContent);
    const plain1 = environmentElementResults.evaluate(makePlainMass("#ff0000"), digestTestContent, plain0);
    assert.equal(plain1.counts.elementsLowered, 0);
    assert.equal(plain0.elements.get("pad")!.structuralKey, plain1.elements.get("pad")!.structuralKey);
  });
});
