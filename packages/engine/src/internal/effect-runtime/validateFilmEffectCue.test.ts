import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateFilmEffectCue } from "./validateFilmEffectCue";

function cue(
  partial: Partial<IAutoMovieFilmTimeline["tracks"]["effects"][number]>,
): IAutoMovieFilmTimeline["tracks"]["effects"][number] {
  return {
    id: "mist",
    recipe: "world-zone",
    zone: "yard",
    startFrame: 12,
    durationFrames: 12,
    intensity: 0.5,
    ...partial,
  };
}

describe("validateFilmEffectCue", () => {
  test("admits a world-zone cue with a positive interval and unit intensity", () => {
    validateFilmEffectCue(cue({}));
    validateFilmEffectCue(cue({ startFrame: 0, intensity: 0 }));
    validateFilmEffectCue(cue({ intensity: 1 }));
    validateFilmEffectCue(
      cue({ startFrame: Number.MAX_SAFE_INTEGER - 1, durationFrames: 1 }),
    );
  });

  test("refuses a negative start, an empty duration, an inexact end and an intensity outside [0, 1]", () => {
    for (const partial of [
      { startFrame: -1 },
      { durationFrames: 0 },
      { startFrame: Number.MAX_SAFE_INTEGER, durationFrames: 1 },
      { intensity: -0.1 },
      { intensity: 1.1 },
    ])
      assert.throws(
        () => validateFilmEffectCue(cue(partial)),
        /Film effect cue "mist" has an invalid recipe, frame interval, or intensity\./,
      );
  });
});
