import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { pathNode } from "../path-tree/pathNode";
import { digestTestContent } from "../test/model/digestTestContent";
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

function assertMatchesProductionLayout(
  input: IEnvironmentInput,
  snap: environmentElementResults.ISnapshot,
): void {
  const prodFaults: ReturnType<typeof environmentElementResults.evaluate>["faults"][number][] = [];
  const prod = environmentLayout(input, digestTestContent, (f) => { prodFaults.push(f); });
  assert.deepEqual(snap.placements, prod.layout.placements);
  assert.deepEqual(snap.spaces, prod.layout.spaces);
  assert.deepEqual(snap.anchors, prod.anchors);
  assert.deepEqual(snap.collisions, prod.collisions);
  assert.deepEqual(snap.drawings, prod.drawings);
  assert.deepEqual(snap.patches, prod.patches);
  assert.deepEqual(snap.portals, prod.portals);
  assert.deepEqual(snap.links, prod.links);
  assert.deepEqual(
    snap.faults.map((f) => [f.segments, f.message, f.origin?.segments ?? null]),
    prodFaults.map((f) => [f.segments, f.message, f.origin?.segments ?? null]),
  );
}

describe("environmentElementResults D14 (#8793 / #7809 GV32)", () => {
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
  });
});
