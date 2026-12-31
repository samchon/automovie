import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findCurveChange } from "../curve-writing/findCurveChange";
import { runInto } from "../curve-writing/runInto";
import { coverSeconds } from "../path-playing/coverSeconds";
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

  test.each([8, 16])("a changed right limit affects the rest after %i unchanged pieces", (count) => {
    const times = Array.from({ length: count + 1 }, (_, i) => i);
    const course = curveOf(times, ...times.slice(1).map((second) => [second - 1, 1, 0, 0]));
    const low = { ...course, terminal: Float64Array.of(7) };
    const high = { ...course, terminal: Float64Array.of(8) };
    for (const end of [count, count + 3]) {
      const whole = { start: 0, end };
      const changed = { start: end === count ? count - 1 : count, end };
      for (const other of [high, course]) {
        assert.deepEqual(findCurveChange(low, other, whole), changed);
        assert.deepEqual(curveChanges(other, low, whole), [changed]);
      }
      const copy = { ...low, terminal: low.terminal.slice() };
      assert.equal(findCurveChange(low, copy, whole), null);
      assert.deepEqual(curveChanges(copy, low, whole), []);
    }
  });

  test.each([8, 16])("a changed pass invalidates all %i repeats and an equal copy none", (count) => {
    const whole = { start: 0, end: count };
    const source = {
      ...curveOf([0, 1], [0, 1, 0, 0]),
      repeats: { count, rise: Float64Array.of(1) },
    };
    const copy = { ...source, repeats: { count, rise: source.repeats.rise.slice() } };
    const other = { ...source, coefficients: Float64Array.of(1, 1, 0, 0) };
    assert.deepEqual(findCurveChange(source, other, whole), whole);
    assert.deepEqual(curveChanges(source, other, whole), [whole]);
    assert.equal(findCurveChange(source, copy, whole), null);
    assert.deepEqual(curveChanges(source, copy, whole), []);
  });

  test("a changed heading holds its right value immediately after the cut", () => {
    const source = { ...curveOf([0, 1], [0, 1, 0, 0]), terminal: Float64Array.of(7) };
    assert.deepEqual(coverSeconds(source, 0, 2).coefficients, Float64Array.of(0, 1, 0, 0, 7, 0, 0, 0));
    assert.deepEqual(coverSeconds(source, -1, 1).terminal, source.terminal);
    for (const from of [0, 0.25]) {
      assert.deepEqual(runInto(source, from, 1).terminal, source.terminal);
      assert.equal(runInto(source, from, 0.5).terminal, undefined);
    }
    const repeated = { ...source, repeats: { count: 2, rise: Float64Array.of(1) } };
    assert.deepEqual(runInto(repeated, 0, 2).terminal, Float64Array.of(8));
    const extended = coverSeconds(repeated, 0, 3);
    assert.deepEqual(extended.times, Float64Array.of(0, 1, 2, 3));
    assert.equal(extended.coefficients[8], 8);
  });

  test("are none of a copy", (): void => {
    assert.deepEqual(curveChanges(before, curveOf([1, 2, 3], [10, 0, 6, -4], [12, 0, 0, 0]), WHOLE), []);
  });
});
