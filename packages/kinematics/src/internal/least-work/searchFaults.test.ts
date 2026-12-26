import { AutoMovieGeometryMotionSampling } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IFaults } from "./IFaults";
import { searchFaults } from "./searchFaults";
import { sizeRow } from "./sizeRow";
import { weighRows } from "./weighRows";

describe("Where something that is asked does not hold", (): void => {
  /** Ask that a value stays below 1, to a tolerance of 0.1, and note where it is read. */
  const ask = (
    valueOf: (second: number) => number | string,
    parts: readonly (readonly [start: number, end: number, still: boolean])[],
  ): { readonly found: IFaults; readonly seconds: readonly number[] } => {
    const seconds: number[] = [];
    const found: IFaults = searchFaults({
      parts: parts.map(([start, end, still]) => ({ start, end, still })),
      side: "left",
      read: (second) => {
        seconds.push(second);
        const value: number | string = valueOf(second);
        return typeof value === "string"
          ? value
          : weighRows(second, [sizeRow("", "m", value, [-Infinity, 1], 0.1)]);
      },
    });
    return { found, seconds };
  };

  test("what stands still is read at both ends alone", (): void => {
    const { found, seconds } = ask(() => 2, [[0, 60, true]]);
    assert.deepEqual(seconds, [0, 60]);
    assert.deepEqual(found.faults.map(({ interval }) => interval), [{ start: 0, end: 60 }]);
    assert.equal(found.sampled, true);
  });

  test("a miss between two knots is found and reaches to the readings that hold", (): void => {
    // Above 1.1 from 0.4 to 0.6 seconds, with its greatest value in the middle.
    const { found, seconds } = ask((second) => 1.3 - 20 * (second - 0.5) ** 2, [[0, 1, false]]);
    assert.ok(seconds.every((second, index) => index === 0 || second - seconds[index - 1]! <= AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-12));
    const [miss, ...others] = found.faults;
    assert.ok(miss !== undefined && others.length === 0);
    assert.ok(miss.interval.start <= 0.4 && miss.interval.start >= 0.4 - AutoMovieGeometryMotionSampling.FRAME_STEP - 1e-9);
    assert.ok(miss.interval.end >= 0.6 && miss.interval.end <= 0.6 + AutoMovieGeometryMotionSampling.FRAME_STEP + 1e-9);
    assert.ok(Math.abs(miss.worst - 0.5) < 1e-9 && Math.abs(miss.weight - 3) < 1e-9);
    assert.ok(Math.abs(Math.max(...miss.cells.weights) - miss.weight) < 1e-9);
  });

  test("one second alone is read once, and two misses stay two", (): void => {
    assert.deepEqual(ask(() => 0, [[3, 3, true]]).seconds, [3]);
    const { found } = ask((second) => (Math.abs(second - 1) < 0.5 ? 0 : 2), [[0, 2, false]]);
    assert.equal(found.faults.length, 2);
  });

  test("where something is missing the other parts are still read", (): void => {
    const { found } = ask((second) => (second < 1 ? "No place." : 2), [[0, 1, false], [1, 2, true]]);
    assert.equal(found.missing, "No place.");
    assert.deepEqual(found.faults.map(({ interval }) => interval), [{ start: 1, end: 2 }]);
  });

  test("weighRows evaluates 3D positional axes by Euclidean distance", (): void => {
    const sampled = weighRows(1.3, [
      sizeRow("x", "m", 0.0008, [0, 0], 0.001),
      sizeRow("y", "m", 0.0007, [0, 0], 0.001),
      sizeRow("z", "m", 0, [0, 0], 0.001),
    ]);
    const expected: number = Math.sqrt(0.0008 * 0.0008 + 0.0007 * 0.0007);
    assert.ok(sampled.weight > 1);
    assert.ok(Math.abs(sampled.remains - expected) < 1e-12);
  });
});
