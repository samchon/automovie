import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { differing } from "./differing";

/** Four pieces of one number, each one second long. Piece `i` stands at `values[i]`. */
function curve(values: readonly number[], repeats?: { readonly count: number; readonly rise: number }): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1, times: Float64Array.from({ length: values.length + 1 }, (_, i) => i),
    coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])),
    ...(repeats && { repeats: { count: repeats.count, rise: Float64Array.of(repeats.rise) } }),
  };
}

describe("The seconds in which curves differ", (): void => {
  const always: readonly IAutoMovieMotionInterval[] = [{ start: -Infinity, end: Infinity }];

  test("equal curves differ nowhere", (): void => {
    assert.deepEqual(differing([curve([1, 2, 3, 4])], [curve([1, 2, 3, 4])]), []);
  });

  test("a changed piece gives its own seconds, and one at an end reaches on for ever", (): void => {
    const before: IAutoMovieStagedCurve = curve([1, 2, 3, 4]);
    assert.deepEqual(differing([before], [curve([1, 2, 5, 4])]), [{ start: 2, end: 3 }]);
    assert.deepEqual(differing([before], [curve([5, 2, 3, 4])]), [{ start: -Infinity, end: 1 }]);
    assert.deepEqual(differing([before], [curve([1, 2, 3, 5])]), [{ start: 3, end: Infinity }]);
    assert.deepEqual(differing([before], [curve([5, 2, 3, 5])]), [{ start: -Infinity, end: 1 }, { start: 3, end: Infinity }]);
  });

  test("zero and minus zero are two values", (): void => {
    assert.deepEqual(differing([curve([1, 0, 3])], [curve([1, -0, 3])]), [{ start: 1, end: 2 }]);
  });

  test("seconds that touch are one interval, also over several curves", (): void => {
    const before: readonly IAutoMovieStagedCurve[] = [curve([1, 2, 3, 4]), curve([1, 2, 3, 4])];
    assert.deepEqual(differing(before, [curve([1, 7, 3, 4]), curve([1, 2, 7, 4])]), [{ start: 1, end: 3 }]);
  });

  test("a piece that was split counts as different as a whole", (): void => {
    const whole: IAutoMovieStagedCurve = curve([1, 2, 3]);
    const split: IAutoMovieStagedCurve = {
      ...whole, times: Float64Array.of(0, 1, 1.5, 2, 3), coefficients: curve([1, 2, 2, 3]).coefficients,
    };
    assert.deepEqual(differing([whole], [split]), [{ start: 1, end: 2 }]);
  });

  test("another number of curves, another kind or another width differs at every second", (): void => {
    const before: IAutoMovieStagedCurve = curve([1, 2]);
    assert.deepEqual(differing([before], [before, before]), always);
    assert.deepEqual(differing([before], [{ ...before, kind: "place", width: 3, coefficients: new Float64Array(24) }]), always);
  });

  test("a change in a period reaches from its first pass to the end", (): void => {
    const before: IAutoMovieStagedCurve = curve([1, 2, 3, 4], { count: 3, rise: 2 });
    assert.deepEqual(differing([before], [curve([1, 2, 5, 4], { count: 3, rise: 2 })]), [{ start: 2, end: Infinity }]);
    // The first pass of both ends at 4 s, and three passes end at 12 s.
    assert.deepEqual(differing([before], [curve([1, 2, 3, 4], { count: 5, rise: 2 })]), [{ start: 12, end: Infinity }]);
    assert.deepEqual(differing([before], [curve([1, 2, 3, 4], { count: 3, rise: 1 })]), [{ start: 4, end: Infinity }]);
    assert.deepEqual(differing([before], [curve([1, 2, 3, 4])]), [{ start: 4, end: Infinity }]);
  });
});
