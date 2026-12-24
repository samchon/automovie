import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { curveChanges } from "./curveChanges";
import { findChanges } from "./findChanges";
import { readsChange } from "./readsChange";

const interval: IAutoMovieMotionInterval = { start: 0, end: 4 };
const curve = (times: readonly number[], values: readonly number[]): IAutoMovieStagedCurve =>
  ({ kind: "scalar", width: 1, times: Float64Array.from(times), coefficients: Float64Array.from(values.flatMap((value) => [value, 0, 0, 0])) });
const piece = (body: number, one: IAutoMovieStagedCurve | null, more: Partial<IAutoMovieResolvedPieces> = {}): IAutoMovieResolvedPieces =>
  ({ body, interval, holder: -1, place: null, attitude: null, coordinates: [one, null], still: Float64Array.of(0, 5), ...more });

describe("What of an earlier look still stands", (): void => {
  const before: IAutoMovieStagedCurve = curve([0, 1, 2, 3, 4], [1, 2, 3, 4]);

  test("only the pieces that differ in a bit count as changed, however the curve is cut", (): void => {
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [1, 2, 3, 4]), interval), []);
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [1, 2 + 2 ** -51, 3, 4]), interval), [{ start: 1, end: 2 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 2, 3, 4], [0, 2, 3, 5]), interval), [{ start: 0, end: 1 }, { start: 3, end: 4 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 1.5, 2, 3, 4], [1, 2, 9, 3, 4]), interval), [{ start: 1, end: 2 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 3, 4], [1, 2, 4]), interval), [{ start: 1, end: 3 }]);
    assert.deepEqual(curveChanges(before, curve([0, 5], [1]), interval), [interval]);
    assert.deepEqual(curveChanges(before, null, interval), [interval]);
  });

  test("a change belongs to its own coordinate, and another holder or time to the whole body", (): void => {
    const changed = findChanges([piece(0, before), piece(1, before)], [piece(0, before), piece(1, curve([0, 1, 2, 3, 4], [1, 2, 0, 4]))], 2);
    assert.deepEqual(changed, [{ root: [], coordinates: [[], []] }, { root: [], coordinates: [[{ start: 2, end: 3 }], []] }]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { still: Float64Array.of(0, 6) })], 1)[0]!.coordinates, [[], [interval]]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { holder: 3 })], 1), [{ root: [interval], coordinates: [[interval], [interval]] }]);

    const reads = (body: number, coordinate: number, start: number, end: number): boolean =>
      readsChange(changed, [{ body, root: false, coordinates: Int32Array.of(coordinate) }], [{ start, end }]);
    assert.deepEqual([reads(1, 0, 0, 4), reads(1, 0, 3, 4), reads(1, 0, 2.5, 2.5)], [true, true, true]);
    assert.deepEqual([reads(1, 0, 3.1, 4), reads(1, 1, 0, 4), reads(0, 0, 0, 4)], [false, false, false]);
  });
});
