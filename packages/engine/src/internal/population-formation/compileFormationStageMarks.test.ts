import type { IAutoMovieFormationDesign, IAutoMovieFormationStageMarkSet } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileFormationStageMarks } from "./compileFormationStageMarks";

// Two files 2 m apart and two ranks 3 m apart: slot 0 rests at (-1, 0) and
// slot 2 at (-1, 3) in the unit's own axes, wherever the unit stands.
const DESIGN: IAutoMovieFormationDesign = {
  id: "unit",
  model: "walker",
  count: 4,
  layout: { kind: "line", files: 2, ranks: 2, spacing: { lateral: 2, depth: 3 } },
  anchor: { x: 100, y: 0, z: -50 },
  facingDeg: 45,
  seed: 1,
  capabilities: [],
  heroOverrides: [{ slot: 3, actor: "hero" }],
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
});
