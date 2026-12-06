import type { IAutoMovieShotEffect } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { shotEffectSourceInterval } from "./shotEffectSourceInterval";

function effect(start: number, end: number): IAutoMovieShotEffect {
  return { id: "dust", zone: "yard", start, end };
}

describe("shotEffectSourceInterval", () => {
  test("owns the frames whose boundary lies in [start, end)", () => {
    const rate = { numerator: 24, denominator: 1 };
    // Boundaries 1/24 s apart: 0.1 s lies inside frame 2, so frame 3 is the
    // first boundary at or after it; 0.5 s is the boundary of frame 12.
    assert.deepEqual(shotEffectSourceInterval(effect(0.1, 0.5), "shot", rate), {
      effect: effect(0.1, 0.5),
      startFrame: 3,
      endFrame: 12,
    });
  });

  test("refuses a negative start, an empty interval and an unrepresentable end", () => {
    const rate = { numerator: 24, denominator: 1 };
    for (const [start, end] of [
      [-1, 1],
      [1, 1],
      [0, Number.MAX_SAFE_INTEGER],
    ] as const)
      assert.throws(
        () => shotEffectSourceInterval(effect(start, end), "shot", rate),
        new RegExp(
          `Shot effect cue "dust" on shot "shot" has an invalid or unrepresentable second interval ${start}\\.\\.${end}\\.`,
        ),
      );
  });
});
