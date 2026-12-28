import type {
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { environmentElementResults } from "./environmentElementResults";
import { environmentLayout } from "./environmentLayout";

function massEntry(
  id: string,
  x: number,
  z: number,
  options?: {
    readonly color?: string;
    readonly on?: readonly [string, ...string[]];
  },
): IAutoMovieEnvironmentEntry {
  return {
    type: "place",
    id,
    place: {
      ...(options?.on ? { on: options.on } : {}),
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
      // GV32 baseline touches all N entries (baselineReads >= count).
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

      // Move 1 mass among N: 1 frame evaluated, 0 other elements lowered!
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
      // Structurally edit 1 mass (change height): exactly 1 element lowered (at N=20 and at N=40)!
      const resizedEntries = makeEntries(1.25).map((entry, idx) =>
        idx === 0 && entry.type === "place" && entry.content.type === "mass"
          ? { ...entry, content: { ...entry.content, height: 2.5 } }
          : entry,
      );
      const resized = environmentElementResults.evaluate(
        {
          scope: [],
          models: { next: new Map() },
          source: { type: "environment", id: "market", entries: resizedEntries },
        },
        digestTestContent,
        moved,
      );
      assert.equal(resized.counts.elementsLowered, 1);
      assert.equal(resized.counts.framesEvaluated, 1);

      // Fresh session equivalence after move.
      const freshMoved = environmentElementResults.evaluate(inputMoved, digestTestContent);
      assert.deepEqual(moved.placements, freshMoved.placements);
      assert.deepEqual(moved.anchors, freshMoved.anchors);
      assert.deepEqual(moved.collisions, freshMoved.collisions);
      assert.deepEqual(moved.faults, freshMoved.faults);

      // Overlap check reads only spatial index neighbours, not all N elements.
      const beforeChecks = moved.counts.overlapCandidatesChecked;
      const hits = moved.overlapsOf("market/m_0");
      assert.deepEqual(hits, []);
      assert.ok(moved.counts.overlapCandidatesChecked - beforeChecks <= 2);
    }

    // 2. Move a used house with N = 12 rooms: 1 frame evaluated; 0 rooms, walls, or routes inside evaluated!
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
    assert.ok(street0.spaces.length === 12);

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

    // 3. Edit a finish: collision, support and routes are NOT evaluated.
    const finishBase = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [massEntry("crate", 0, 0, { color: "#112233" }), massEntry("other", 5, 0)],
        },
      },
      digestTestContent,
    );
    const finishEdited = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [massEntry("crate", 0, 0, { color: "#ffaa00" }), massEntry("other", 5, 0)],
        },
      },
      digestTestContent,
      finishBase,
    );
    assert.equal(finishEdited.counts.framesEvaluated, 0);
    assert.equal(finishEdited.counts.elementsLowered, 0);
    assert.equal(finishEdited.counts.collisionsEvaluated, 0);
    assert.equal(finishEdited.counts.supportsEvaluated, 0);
    assert.equal(finishEdited.counts.routesEvaluated, 0);
    assert.equal(finishEdited.counts.appearancesEvaluated, 1);
    assert.notDeepEqual(
      finishEdited.drawings[0]!.model.materials[0]!.baseColor,
      finishBase.drawings[0]!.model.materials[0]!.baseColor,
    );

    // 4. Remove an anchor that others stand on: exactly its dependants fail, each citing the anchor as cause.
    const depBase = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [
            massEntry("pad", 0, 0),
            massEntry("a", 1, 0, { on: ["pad"] }),
            massEntry("b", 2, 0, { on: ["a"] }),
            massEntry("free", 10, 0),
          ],
        },
      },
      digestTestContent,
    );
    assert.deepEqual(depBase.faults, []);
    const depRemoved = environmentElementResults.evaluate(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "yard",
          entries: [
            massEntry("a", 1, 0, { on: ["pad"] }),
            massEntry("b", 2, 0, { on: ["a"] }),
            massEntry("free", 10, 0),
          ],
        },
      },
      digestTestContent,
      depBase,
    );
    assert.deepEqual(depRemoved.placements.map((p) => p.entryId), ["free"]);
    assert.equal(depRemoved.faults.length, 2);
    assert.ok(depRemoved.faults[0]!.message.includes('["pad"]'));
    assert.ok(depRemoved.faults[1]!.origin === depRemoved.faults[0]);

    // 5. Edit an element after 100 edits elsewhere: equals a fresh session with findings in the same order.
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
    // Final edit on element 0 after 100 edits elsewhere:
    currentEntries = currentEntries.map((e, i) =>
      i === 0 ? massEntry("e_0", 0.5, 0.25, { color: "#44aa88" }) : e,
    );
    const after101 = environmentElementResults.evaluate(
      { scope: [], models: { next: new Map() }, source: { type: "environment", id: "lot", entries: currentEntries } },
      digestTestContent,
      snap,
    );
    const fresh101 = environmentElementResults.evaluate(
      { scope: [], models: { next: new Map() }, source: { type: "environment", id: "lot", entries: currentEntries } },
      digestTestContent,
    );
    assert.deepEqual(after101.placements, fresh101.placements);
    assert.deepEqual(after101.anchors, fresh101.anchors);
    assert.deepEqual(after101.collisions, fresh101.collisions);
    assert.deepEqual(after101.drawings, fresh101.drawings);
    assert.deepEqual(after101.faults, fresh101.faults);
  });
});
