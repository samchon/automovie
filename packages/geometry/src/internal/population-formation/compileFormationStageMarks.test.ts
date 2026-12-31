import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePopulationDesign,
  IAutoMovieFormationStageMarkSet,
  IAutoMovieVector3,
} from "@automovie/interface";

import { watchPlaces } from "../test/population/watchPlaces";
import { compileFormationStageMarks } from "./compileFormationStageMarks";

// Two files 2 m apart and two ranks 3 m apart: slot 0 rests at (-1, 0) and
// slot 2 at (-1, 3) in the unit's own axes, wherever the unit stands.
const DESIGN: IAutoMoviePopulationDesign = {
  id: "unit",
  model: "walker",
  count: 4,
  layout: { kind: "grid", rows: 2, columns: 2, spacing: { x: 2, z: 3 } },
  anchor: { x: 100, y: 0, z: -50 },
  facingDeg: 45,
  seed: 1,
  heroes: [{ slot: 3, actor: "hero" }],
};

function set(
  id: string,
  start: number,
  end: number,
  marks: IAutoMovieFormationStageMarkSet.IMark[],
  easing?: IAutoMovieFormationStageMarkSet["easing"],
): IAutoMovieFormationStageMarkSet {
  return { id, start, end, marks, ...(easing === undefined ? {} : { easing }) };
}

describe("compileFormationStageMarks", () => {
  test("moves a slot from rest to its mark in the unit's local axes", () => {
    const [cue] = compileFormationStageMarks(DESIGN, [set("a", 0, 2, [{ slot: 0, lateral: 0, depth: 6 }])]);
    assert.deepEqual(cue, {
      id: "a.slot.0",
      formation: "unit",
      slots: [0],
      start: 0,
      end: 2,
      from: { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 },
      to: { present: true, offset: { x: 1, y: 0, z: 6 }, facingOffsetDeg: 0 },
      easing: "linear",
    });
  });

  test("starts a later set from the slot's previous mark", () => {
    const cues = compileFormationStageMarks(DESIGN, [
      set("a", 0, 2, [{ slot: 0, lateral: 0, depth: 6 }]),
      set("b", 2, 4, [{ slot: 0, lateral: 4, depth: 6, facingOffsetDeg: 30 }], "easeIn"),
    ]);
    assert.deepEqual(cues[1]!.from, { present: true, offset: { x: 1, y: 0, z: 6 }, facingOffsetDeg: 0 });
    // The offset is still measured from the slot's rest, not from the last mark.
    assert.deepEqual(cues[1]!.to, { present: true, offset: { x: 5, y: 0, z: 6 }, facingOffsetDeg: 30 });
    assert.equal(cues[1]!.easing, "easeIn");
    // Each cue owns its start state.
    assert.notEqual(cues[1]!.from.offset, cues[0]!.to.offset);
  });

  test("keeps the previous facing when a mark leaves it out", () => {
    const cues = compileFormationStageMarks(DESIGN, [
      set("a", 0, 1, [{ slot: 2, lateral: -1, depth: 3, facingOffsetDeg: -20 }]),
      set("b", 1, 2, [{ slot: 2, lateral: -1, depth: 4 }]),
    ]);
    assert.deepEqual(cues[0]!.to.offset, { x: 0, y: 0, z: 0 });
    assert.equal(cues[1]!.to.facingOffsetDeg, -20);
    assert.deepEqual(cues[1]!.to.offset, { x: 0, y: 0, z: 1 });
  });

  test("refuses repeated ids, overlapping or empty intervals, empty sets and named slots", () => {
    const mark = { slot: 0, lateral: 0, depth: 0 };
    const refuse = (sets: IAutoMovieFormationStageMarkSet[]): void => {
      assert.throws(() => compileFormationStageMarks(DESIGN, sets), RangeError);
    };
    refuse([set("a", 0, 1, [mark]), set("a", 1, 2, [mark])]);
    refuse([set("a", 0, 2, [mark]), set("b", 1, 3, [mark])]);
    refuse([set("a", 1, 1, [mark])]);
    refuse([set("a", 0, 1, [])]);
    refuse([set("a", 0, 1, [{ slot: 3, lateral: 0, depth: 0 }])]);
    refuse([set("a", 0, 1, [mark, mark])]);
  });

  test("reads the place of a slot once however many sets name it, and reaches each mark", () => {
    const SETS: number = 3;
    for (const count of [4, 8]) {
      let reads: number = 0;
      const places: IAutoMovieVector3[] = Array.from(
        { length: count },
        (_, slot): IAutoMovieVector3 => ({ x: 0.1 * slot, y: 0, z: 0.7 * slot }),
      );
      const design: IAutoMoviePopulationDesign = {
        ...DESIGN,
        count,
        heroes: [],
        layout: watchPlaces(places, (): void => void ++reads),
      };
      const sheet: IAutoMovieFormationStageMarkSet[] = Array.from({ length: SETS }, (_, i) =>
        set(`set-${i}`, i, i + 1, places.map((_, slot) => ({
          slot, lateral: 0.3 * slot - i, depth: 1.1 * i + slot / 3, facingOffsetDeg: 10 * i,
        }))),
      );
      const cues = compileFormationStageMarks(design, sheet);
      assert.equal(cues.length, SETS * count);
      assert.equal(reads, count);

      // Compiled apart, each mark places its slot anew and ends in the same state.
      reads = 0;
      const apart = sheet.flatMap((one) =>
        one.marks.flatMap((mark) => compileFormationStageMarks(design, [{ ...one, marks: [mark] }])),
      );
      assert.equal(reads, SETS * count);
      assert.deepEqual(cues.map(({ id, to }) => [id, to]), apart.map(({ id, to }) => [id, to]));

      // The offset and its sum with the place round once each.
      sheet.flatMap(({ marks }) => marks).forEach(({ slot, lateral, depth }, i): void => {
        const { offset } = cues[i]!.to;
        for (const [place, moved, mark] of [
          [places[slot]!.x, offset.x, lateral],
          [places[slot]!.z, offset.z, depth],
        ] as const)
          assert.ok(
            Math.abs(place + moved - mark) <= Number.EPSILON * (Math.abs(moved) + Math.abs(mark)),
            `slot ${slot} misses ${mark}`,
          );
      });
    }
  });

  test("lays out no block whose slots have no mark", () => {
    const read: number[] = [0, 0, 0];
    const design: IAutoMoviePopulationDesign = {
      ...DESIGN,
      count: 6,
      heroes: [],
      blocks: read.map((_, block) => ({
        count: 2,
        offset: { x: 10 * block, z: 0 },
        get layout(): IAutoMoviePopulationDesign["layout"] {
          ++read[block];
          return DESIGN.layout;
        },
      })),
    };
    // Slot 3 is the second of the middle block and rests at 10 + 1.
    const [cue] = compileFormationStageMarks(design, [set("a", 0, 1, [{ slot: 3, lateral: 13, depth: 2 }])]);
    assert.deepEqual(cue!.to.offset, { x: 2, y: 0, z: 2 });
    assert.deepEqual(read.map((times) => times > 0), [false, true, false]);
  });

  test("moves the slot of a hero that stands for a part of the shot alone", () => {
    const design: IAutoMoviePopulationDesign = { ...DESIGN, heroes: [{ slot: 3, actor: "hero", from: 1 }] };
    // Slot 3 rests at (1, 3).
    const [cue] = compileFormationStageMarks(design, [set("a", 0, 1, [{ slot: 3, lateral: 2, depth: 5 }])]);
    assert.deepEqual(cue!.to.offset, { x: 1, y: 0, z: 2 });
  });
});
