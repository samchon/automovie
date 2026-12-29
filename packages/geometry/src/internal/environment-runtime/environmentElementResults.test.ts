import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
import { saloonSpace } from "../test/part-model/saloonSpace";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentElementResults } from "./environmentElementResults";
import { environmentGround } from "./environmentGround";
import { environmentLayout } from "./environmentLayout";
import { placedModelPath } from "./placedModelPath";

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
  if (
    actual !== null &&
    expected !== null &&
    typeof actual === "object" &&
    typeof expected === "object"
  ) {
    const aKeys = Object.keys(actual).sort();
    const eKeys = Object.keys(expected).sort();
    assert.deepEqual(aKeys, eKeys, `${path} keys`);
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
  assertDeepClose(snap.state.collisions, prod.collisions, "state.collisions");
  assert.deepEqual(snap.state.drawings, prod.drawings);
  assertDeepClose(snap.state.patches, prod.patches, "state.patches");
  assert.deepEqual(snap.state.grounds, prod.grounds);
  assert.deepEqual(snap.state.lights, prod.lights);
  assert.deepEqual(snap.state.sets, prod.sets);
  assertDeepClose(snap.state.terrain, prod.terrain, "state.terrain");
  assertDeepClose(snap.state.instances, prod.instances, "state.instances");
  assert.deepEqual(snap.state.props, prod.props);
  assert.deepEqual(snap.state.fixtures, prod.fixtures);
  assert.deepEqual(snap.state.hosts, prod.hosts);
  assert.deepEqual(snap.state.tracks, prod.tracks);
  assertDeepClose(snap.state.portals, prod.portals, "state.portals");
  assertDeepClose(snap.state.links, prod.links, "state.links");
  assertDeepClose(snap.state.layers, prod.layers, "state.layers");
  assertDeepClose(snap.state.rooms, prod.rooms, "state.rooms");
  assertDeepClose(snap.state.mounts, prod.mounts, "state.mounts");
  assertDeepClose(snap.state.sweeps, prod.sweeps, "state.sweeps");
  assertDeepClose(snap.state.mechanism, prod.mechanism, "state.mechanism");
  assert.deepEqual(
    snap.faults.map((f) => [f.segments, f.message, f.origin?.segments ?? null]),
    prodFaults.map((f) => [f.segments, f.message, f.origin?.segments ?? null]),
  );
}

describe("environmentElementResults D14 (#8793 / #7809 GV32)", () => {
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

  it("counts preparation of independent rooms after one edit", () => {
    const measures: number[][] = [];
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
      assert.deepEqual(cold.faults.map((f) => f.message), []);
      assert.equal(cold.spaces.length, rooms);
      visits = 0;
      const edit = environmentElementResults.evaluate(input(changed), digestTestContent, cold);
      const work = [edit.counts.childSpacesLowered, visits];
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
      measures.push([...work, undo.counts.childSpacesLowered, visits]);
      assert.deepEqual(undo.placements, cold.placements);
      assert.notDeepEqual(edit.state.layers, cold.state.layers);
    }
    assert.ok(measures.every(([lowered, reads, undone, restored]) =>
      lowered === 1 && undone === 1 && reads === 8 && restored === reads), JSON.stringify(measures));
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
