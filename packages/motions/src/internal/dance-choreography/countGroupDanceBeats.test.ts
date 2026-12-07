import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IGroupDanceCount } from "./IGroupDanceCount";
import { countGroupDanceBeats } from "./countGroupDanceBeats";

describe("countGroupDanceBeats", () => {
  test("counts four beats per conga phrase and eight beats per phrase for other group dances", () => {
    const conga: IGroupDanceCount = countGroupDanceBeats({ kind: "conga", repeats: 3 });
    assert.deepEqual(conga, { repeats: 3, vary: 0.02, counts: 12 });

    const line: IGroupDanceCount = countGroupDanceBeats({
      kind: "line",
      repeats: 2,
      vary: 0,
    });
    assert.deepEqual(line, { repeats: 2, vary: 0, counts: 16 });
  });

  test("rounds fractional repeats >= 1 and refuses counts below 1 or negative timing variation", () => {
    assert.deepEqual(countGroupDanceBeats({ kind: "conga", repeats: 1.6 }), {
      repeats: 2,
      vary: 0.02,
      counts: 8,
    });
    for (const repeats of [0, 0.4, -2]) {
      assert.throws(
        () => countGroupDanceBeats({ kind: "conga", repeats }),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "repeats",
      );
    }
    assert.throws(
      () => countGroupDanceBeats({ kind: "line", vary: -0.01 }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "vary",
    );
  });
});
