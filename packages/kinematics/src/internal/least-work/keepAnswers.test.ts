import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { changesOfReads } from "./changesOfReads";
import { curveChanges } from "./curveChanges";
import { cutSeconds } from "./cutSeconds";
import { findChanges } from "./findChanges";
import { looseCuts } from "./looseCuts";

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
    // A piece that begins with the same numbers goes the same way until one of both ends.
    assert.deepEqual(curveChanges(before, curve([0, 1, 1.5, 2, 3, 4], [1, 2, 9, 3, 4]), interval), [{ start: 1.5, end: 2 }]);
    assert.deepEqual(curveChanges(before, curve([0, 1, 3, 4], [1, 2, 4]), interval), [{ start: 2, end: 3 }]);
    assert.deepEqual(curveChanges(before, null, interval), [interval]);
  });

  test("a rest that lasts longer is the same one up to its earlier end", (): void => {
    const longer: IAutoMovieMotionInterval = { start: 0, end: 6 };
    assert.deepEqual(curveChanges(curve([0, 4], [1]), curve([0, 6], [1]), longer), [{ start: 4, end: 6 }]);
    assert.deepEqual(curveChanges(curve([0, 4], [1]), curve([0, 6], [2]), longer), [longer]);
    const [was, is] = [piece(0, curve([0, 4], [1])), piece(0, curve([0, 6], [1]), { interval: longer })];
    assert.deepEqual(findChanges([was], [is], 1)[0]!.coordinates[0], [{ start: 4, end: 6 }]);
  });

  test("a change belongs to its own coordinate, and another holder or time to the whole body", (): void => {
    const changed = findChanges([piece(0, before), piece(1, before)], [piece(0, before), piece(1, curve([0, 1, 2, 3, 4], [1, 2, 0, 4]))], 2);
    assert.deepEqual(changed, [{ root: [], coordinates: [[], []] }, { root: [], coordinates: [[{ start: 2, end: 3 }], []] }]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { still: Float64Array.of(0, 6) })], 1)[0]!.coordinates, [[], [interval]]);
    assert.deepEqual(findChanges([piece(0, before)], [piece(0, before, { holder: 3 })], 1), [{ root: [interval], coordinates: [[interval], [interval]] }]);

    const reads = (body: number, coordinate: number) =>
      changesOfReads(changed, [{ body, root: true, coordinates: Int32Array.of(coordinate) }]);
    assert.deepEqual([reads(1, 0), reads(1, 1), reads(0, 0)], [[{ body: 1, intervals: [{ start: 2, end: 3 }] }], [], []]);
  });

  test("independent wanted edit compares the sign of the first coincident piece cut", () => {
    const a = piece(0, null, { interval: { start: -1, end: -0 } });
    const b = piece(1, null, { interval: { start: 0, end: 1 } });
    const time = { start: -1, end: 1 };
    assert.deepEqual(cutSeconds([], time, [a.interval.end, b.interval.start]), [-1, -0, 1]);
    assert.deepEqual(cutSeconds([], time, [b.interval.start, a.interval.end]), [-1, 0, 1]);
    assert.deepEqual(looseCuts([a, b], [b, a]), [-0]);
    assert.deepEqual(looseCuts([b, a], [a, b]), [0]);
    assert.deepEqual(looseCuts([a, b], [a, b, a]), []);
  });

  test("independent wanted edit cannot prove a coordinate unchanged without any piece for it", () => {
    const empty = findChanges([], [], 1);
    const read = { body: 0, root: false, coordinates: Int32Array.of(0) };
    assert.equal(changesOfReads(empty, [read]), null);
    assert.equal(changesOfReads(empty, [{ ...read, body: 1 }]), null);
    assert.deepEqual(changesOfReads(empty, []), []);
  });

  test("coordinates that change at the same time count as one time, and a gap keeps two apart", (): void => {
    const changed = findChanges(
      [piece(0, before, { coordinates: [before, before] })],
      [piece(0, before, { coordinates: [curve([0, 1, 2, 3, 4], [0, 2, 3, 5]), curve([0, 1, 2, 3, 4], [1, 0, 3, 4])] })],
      1,
    );
    assert.deepEqual(
      changesOfReads(changed, [{ body: 0, root: true, coordinates: Int32Array.of(0, 1) }]),
      [{ body: 0, intervals: [{ start: 0, end: 2 }, { start: 3, end: 4 }] }],
    );
  });
});
