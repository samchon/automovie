import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sortProductionFilmEffectCues } from "./sortProductionFilmEffectCues";

function cue(
  id: string,
  startFrame: number,
): IAutoMovieFilmTimeline["tracks"]["effects"][number] {
  return {
    id,
    recipe: "world-zone",
    zone: "yard",
    startFrame,
    durationFrames: 1,
    intensity: 1,
  };
}

describe("sortProductionFilmEffectCues", () => {
  test("orders by start frame, then by code unit, and leaves the input alone", () => {
    const input = [cue("b", 4), cue("a", 4), cue("Z", 4), cue("z", 0)];
    const sorted = sortProductionFilmEffectCues(input);
    // "Z" (0x5a) precedes "a" (0x61) by code unit, whatever the locale says.
    assert.deepEqual(
      sorted.map(({ id }) => id),
      ["z", "Z", "a", "b"],
    );
    assert.deepEqual(
      input.map(({ id }) => id),
      ["b", "a", "Z", "z"],
    );
  });
});
