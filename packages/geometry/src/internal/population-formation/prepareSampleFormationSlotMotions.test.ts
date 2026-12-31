import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationSlotMotion, IAutoMovieFormationSlotState } from "@automovie/interface";

import { watchMath } from "../test/watchMath";
import { prepareSampleFormationSlotMotion } from "./prepareSampleFormationSlotMotion";
import { prepareSampleFormationSlotMotions } from "./prepareSampleFormationSlotMotions";

function state(x: number): IAutoMovieFormationSlotState {
  return { present: true, offset: { x, y: 0, z: 0 }, facingOffsetDeg: 0 };
}

function cue(id: string, formation: string, slots: number[], start: number, to: number): IAutoMovieFormationSlotMotion {
  return { id, formation, slots, start, end: start + 2, from: state(0), to: state(to), easing: "easeInOut" };
}

const IDENTITY: IAutoMovieFormationSlotState = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };

describe("prepareSampleFormationSlotMotions", () => {
  const motions = [
    cue("b", "unit", [1, 2, 2], 3, 4),
    cue("a", "unit", [2], 0, 1),
    cue("flank", "other", [1], 0, 9),
    cue("c", "unit", [5], 0, 7),
  ];

  test("reads every selected slot as its single-slot reader does", () => {
    const read = prepareSampleFormationSlotMotions(motions, "unit", [1, 2]);
    for (const slot of [1, 2])
      for (const t of [-1, 0.5, 2, 3.5, 6])
        assert.deepEqual(read(slot)(t), prepareSampleFormationSlotMotion(motions, "unit", slot)(t), `${slot}@${t}`);
  });

  test("reads identity for an unselected slot, no slots or no cues", () => {
    assert.deepEqual(prepareSampleFormationSlotMotions(motions, "unit", [1, 2])(5)(1), IDENTITY);
    assert.deepEqual(prepareSampleFormationSlotMotions(motions, "unit", [])(1)(4), IDENTITY);
    assert.deepEqual(prepareSampleFormationSlotMotions([], "unit", [1])(1)(4), IDENTITY);
  });

  test("visits each cue once for all slots, and none to read a second", () => {
    const CUES: number = 12;
    for (const count of [8, 16]) {
      const slots: number[] = Array.from({ length: count }, (_, slot) => slot);
      // Every cue moves all slots, or every cue moves one.
      const plans: readonly (readonly [boolean, (i: number) => number[]])[] = [
        [true, () => slots], [false, (i) => [i % count]],
      ];
      for (const [dense, slotsOf] of plans) {
        let visits: number = 0;
        const source = Array.from({ length: CUES }, (_, i): IAutoMovieFormationSlotMotion => ({
          ...cue(`c${String(i).padStart(2, "0")}`, "unit", slotsOf(i), 3 * i, i + 1),
          get formation(): string {
            ++visits;
            return "unit";
          },
        }));
        const together = prepareSampleFormationSlotMotions(source, "unit", slots);
        assert.equal(visits, CUES);
        visits = 0;
        const apart = slots.map((slot) => prepareSampleFormationSlotMotion(source, "unit", slot));
        assert.equal(visits, count * CUES);

        visits = 0;
        for (const slot of slots)
          for (let t: number = -1; t <= 3 * CUES; t += 0.5) {
            let found: IAutoMovieFormationSlotState | undefined;
            const midpoints: number = watchMath("floor", (): void => void (found = together(slot)(t))).length;
            assert.ok(midpoints <= Math.floor(Math.log2(CUES)) + 1, `${midpoints} midpoints`);
            assert.deepEqual(found, apart[slot]!(t), `${slot}@${t}`);
          }
        assert.equal(visits, 0);
        // Slots that every cue moves together share one track.
        assert.equal(together(0) === together(count - 1), dense);
      }
    }
  });

  test("blends one slot through its own cues and holds what each of them leaves", () => {
    const go = (id: string, start: number, end: number, to: number, present: boolean): IAutoMovieFormationSlotMotion => ({
      id, formation: "unit", slots: [3], start, end, easing: "linear", from: state(to - 4), to: { ...state(to), present },
    });
    const read = prepareSampleFormationSlotMotion([go("b", 4, 8, 8, true), go("a", 0, 2, 4, false)], "unit", 3);
    for (const [t, x, present] of [
      [-1, 0, true], [0, 0, true], [1, 2, true], [2, 4, false], [3, 4, false], [4, 4, true], [7, 7, true], [9, 8, true],
    ] as const) {
      assert.equal(read(t).offset.x, x, `at ${t}`);
      assert.equal(read(t).present, present, `at ${t}`);
    }
  });
});
