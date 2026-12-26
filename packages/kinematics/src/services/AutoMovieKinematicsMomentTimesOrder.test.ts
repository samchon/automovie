import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMomentTimes } from "./AutoMovieKinematicsMomentTimes";

const moment = (second: number | null): IAutoMovieResolvedMoment => ({
  statement: null,
  side: "at",
  second,
  between: null,
  shift: 0,
});

const duration = (
  from: number,
  to: number,
  least: number,
  most: number,
): IAutoMovieResolvedDuration => ({
  from,
  to,
  least,
  most,
  prefers: null,
  statement: null,
  limit: null,
});

describe("AutoMovieKinematicsMomentTimes.order", (): void => {
  test("orders tied moments by exact offset across time scales and preserves list order for untied or simultaneous moments", (): void => {
    for (const timeScale of [1e-3, 1, 1e3]) {
      const moments: readonly IAutoMovieResolvedMoment[] = [
        moment(0),
        moment(5 * timeScale),
        moment(1 * timeScale),
        moment(null),
        moment(null),
        moment(null),
        moment(null),
      ];
      const durations: readonly IAutoMovieResolvedDuration[] = [
        // Exact ties link moment 3 -> 4 (+2s) and 4 -> 5 (+3s).
        duration(3, 4, 2 * timeScale, 2 * timeScale),
        duration(4, 5, 3 * timeScale, 3 * timeScale),
        // Non-exact bound does not tie moment 6 to moment 3.
        duration(3, 6, 1 * timeScale, 4 * timeScale),
      ];
      // Listed out of chronological order: [fixed-5s, chain-c, free, fixed-1s, chain-a, chain-b]
      const listed = [1, 5, 6, 2, 3, 4];
      const ordered = AutoMovieKinematicsMomentTimes.order({ moments, durations, listed });
      // Tied fixed moments (indices 0 & 3) swap so fixed-1s precedes fixed-5s.
      // Tied chain moments (indices 1, 4, 5) sort as chain-a (4), chain-b (5), chain-c (1).
      // Untied free (index 2) stays in place.
      assert.deepEqual(ordered, [3, 4, 2, 0, 5, 1]);
      // Duplicate simultaneous moments preserve original relative list order.
      const simultaneous = AutoMovieKinematicsMomentTimes.order({
        moments: [moment(0), moment(2 * timeScale), moment(2 * timeScale)],
        durations: [],
        listed: [2, 1],
      });
      assert.deepEqual(simultaneous, [0, 1]);
    }
  });
});
