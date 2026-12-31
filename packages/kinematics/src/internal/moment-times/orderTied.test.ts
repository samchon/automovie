import type { IAutoMovieResolvedDuration, IAutoMovieResolvedMoment } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { orderTied } from "./orderTied";

const momentAt = (second: number | null): IAutoMovieResolvedMoment => ({ statement: null, side: "at", second, between: null, shift: 0 });
const lasts = (from: number, to: number, least: number, most: number = least): IAutoMovieResolvedDuration => ({ from, to, least, most, prefers: null, statement: null, limit: null });

/** The begin, the end, two free moments, and two more behind the first of these. */
const moments: readonly IAutoMovieResolvedMoment[] = [0, null, null, null, null, null].map(momentAt);
const durations: readonly IAutoMovieResolvedDuration[] = [lasts(2, 4, 0.5), lasts(2, 5, 0.2)];

describe("Listed moments in the order of time", (): void => {
  test("those at a fixed distance follow that, and the others the list", (): void => {
    assert.deepEqual(orderTied({ moments, durations, listed: [4, 2, 5] }), [1, 2, 0]);
    assert.deepEqual(orderTied({ moments, durations, listed: [4, 3, 5] }), [2, 1, 0]);
    assert.deepEqual(orderTied({ moments, durations, listed: [3, 2] }), [0, 1]);
  });

  test("a distance that is stated in any order and backwards ties as well", (): void => {
    assert.deepEqual(orderTied({ moments, durations: [...durations, lasts(3, 2, -1)], listed: [3, 4, 5] }), [2, 1, 0]);
    assert.deepEqual(orderTied({ moments, durations: [lasts(2, 4, 0.5, 0.6)], listed: [4, 2] }), [0, 1]);
  });

  test("stated seconds count from the begin of the staging", (): void => {
    const stated: readonly IAutoMovieResolvedMoment[] = [0, null, null, 0.4, null, null].map(momentAt);
    // The free one stands 0.1 s before the stated one.
    assert.deepEqual(orderTied({ moments: stated, durations: [...durations, lasts(2, 3, 0.1)], listed: [4, 3, 2, 0] }), [3, 2, 1, 0]);
  });

  test("one that is named twice keeps the order of the list", (): void => {
    assert.deepEqual(orderTied({ moments, durations, listed: [5, 2, 5] }), [1, 0, 2]);
  });

  test("looking up an intermediate moment cannot change a rounded tie", () => {
    const tied = orderTied.prepare(moments, [
      lasts(2, 3, 1), lasts(1, 2, 2 ** 53), lasts(0, 1, -(2 ** 53)),
    ]);
    const first = tied.order([3, 0]);
    tied.order([2, 0]);
    assert.deepEqual(tied.order([3, 0]), first);
  });
});
