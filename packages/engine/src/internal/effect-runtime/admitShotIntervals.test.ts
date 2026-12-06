import type { IAutoMovieShotEffectFilmInterval } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitShotIntervals } from "./admitShotIntervals";
import { admitUniqueFilmEffectIds } from "./admitUniqueFilmEffectIds";

function interval(
  startFrame: number,
  endFrame: number,
): IAutoMovieShotEffectFilmInterval {
  return { cue: "dust", shot: "shot", zone: "yard", startFrame, endFrame };
}

describe("admitShotIntervals", () => {
  test("returns the same intervals in input order", () => {
    const intervals = [interval(4, 8), interval(0, 2)];
    assert.equal(admitShotIntervals(intervals), intervals);
  });

  test("refuses a negative start or an empty interval", () => {
    for (const bad of [interval(-1, 2), interval(3, 3)])
      assert.throws(
        () => admitShotIntervals([interval(0, 1), bad]),
        /Shot effect cue "dust" has an invalid film-frame interval\./,
      );
  });
});

describe("admitUniqueFilmEffectIds", () => {
  test("admits distinct ids and names the first repeated one", () => {
    admitUniqueFilmEffectIds(["a", "b"], "zone", (id: string): string => id);
    assert.throws(
      () =>
        admitUniqueFilmEffectIds(["a", "b", "a", "b"], "zone", (id: string): string => id),
      /Film effect world zone id "a" must be unique\./,
    );
  });
});
