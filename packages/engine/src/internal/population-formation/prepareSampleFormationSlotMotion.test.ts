import type { IAutoMovieFormationSlotMotion, IAutoMovieFormationSlotState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSampleFormationSlotMotion } from "./prepareSampleFormationSlotMotion";

function state(x: number): IAutoMovieFormationSlotState {
  return { present: true, offset: { x, y: 0, z: 0 }, facingOffsetDeg: 0 };
}

function cue(
  id: string,
  formation: string,
  slots: number[],
  start: number,
  from: number,
  to: number,
): IAutoMovieFormationSlotMotion {
  return { id, formation, slots, start, end: start + 2, from: state(from), to: state(to), easing: "linear" };
}

describe("prepareSampleFormationSlotMotion", () => {
  const motions = [
    cue("later", "unit", [1, 2], 4, 3, 5),
    cue("other unit", "flank", [1], 0, 0, 9),
    cue("other slot", "unit", [7], 0, 0, 9),
    cue("first", "unit", [1], 0, 0, 3),
  ];

  test("reads the identity state before the slot's first cue", () => {
    assert.deepEqual(prepareSampleFormationSlotMotion(motions, "unit", 1)(-1), {
      present: true,
      offset: { x: 0, y: 0, z: 0 },
      facingOffsetDeg: 0,
    });
  });

  test("plays only the formation's cues for the slot, in start order", () => {
    const read = prepareSampleFormationSlotMotion(motions, "unit", 1);
    assert.equal(read(1).offset.x, 1.5);
    assert.equal(read(3).offset.x, 3);
    assert.equal(read(5).offset.x, 4);
    assert.equal(read(9).offset.x, 5);
  });

  test("reads identity for a slot no cue names", () => {
    assert.equal(prepareSampleFormationSlotMotion(motions, "unit", 4)(5).offset.x, 0);
  });
});
