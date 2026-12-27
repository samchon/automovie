import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { curveChanges } from "./curveChanges";

/** A coordinate over some knots, by the four numbers of each piece. */
const curveOf = (times: readonly number[], ...pieces: readonly (readonly number[])[]): IAutoMovieStagedCurve => ({
  kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(pieces.flat()),
});

describe("The seconds in which two curves of one coordinate differ", (): void => {
  const WHOLE = { start: 0, end: 5 } as const;
  const before = curveOf([1, 2, 3], [10, 0, 6, -4], [12, 0, 0, 0]);

  test("reach over the rest before the first knot when it begins elsewhere", (): void => {
    const led = curveOf([1, 2, 3], [14, 0, -6, 4], [12, 0, 0, 0]);
    assert.deepEqual(curveChanges(before, led, WHOLE), [{ start: 0, end: 2 }]);
    // One that only leaves its first value otherwise rests before it as it did.
    const swung = curveOf([1, 2, 3], [10, 3, 0, -1], [12, 0, 0, 0]);
    assert.deepEqual(curveChanges(before, swung, WHOLE), [{ start: 1, end: 2 }]);
  });

  test("reach over the rest behind the last knot when it ends elsewhere", (): void => {
    const led = curveOf([1, 2, 3], [10, 0, 6, -4], [12, 0, 3, -2]);
    assert.deepEqual(curveChanges(before, led, WHOLE), [{ start: 2, end: 5 }]);
    assert.deepEqual(curveChanges(before, led, { start: 0, end: 3 }), [{ start: 2, end: 3 }]);
  });

  test("are none of a copy", (): void => {
    assert.deepEqual(curveChanges(before, curveOf([1, 2, 3], [10, 0, 6, -4], [12, 0, 0, 0]), WHOLE), []);
  });
});
