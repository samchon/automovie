import type { IAutoMovieFormationSlotMotion, IAutoMovieFormationSlotState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
});
