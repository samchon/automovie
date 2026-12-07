import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFormationSlotMotion } from "@automovie/interface";

import { compareFormationSlotCues } from "./compareFormationSlotCues";

function cue(id: string, start: number): IAutoMovieFormationSlotMotion {
  const state = { present: true, offset: { x: 0, y: 0, z: 0 }, facingOffsetDeg: 0 };
  return { id, formation: "unit", slots: [0], start, end: start + 1, from: state, to: state, easing: "linear" };
}

describe("compareFormationSlotCues", () => {
  test("orders cues by start time first", () => {
    assert.ok(compareFormationSlotCues(cue("z", 1), cue("a", 2)) < 0);
    assert.ok(compareFormationSlotCues(cue("a", 2), cue("z", 1)) > 0);
  });

  test("breaks equal starts by UTF-16 code units, not locale", () => {
    // "B" (U+0042) precedes "a" (U+0061) in code-unit order.
    assert.ok(compareFormationSlotCues(cue("B", 1), cue("a", 1)) < 0);
    assert.equal(compareFormationSlotCues(cue("a", 1), cue("a", 1)), 0);
  });
});
