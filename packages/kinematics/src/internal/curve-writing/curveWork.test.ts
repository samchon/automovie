import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { hurriedRows } from "../moment-times/hurriedRows";
import { clearTurns } from "../path-playing/clearTurns";
import { findFrameAxes } from "../path-playing/findFrameAxes";
import { watchHost } from "../test/watchHost";
import { brakeCurve } from "./brakeCurve";
import { distinctSeconds } from "./distinctSeconds";
import { fadeSecond } from "./fadeSecond";

/** One straight unit of progress per second, with the upright frame at every knot. */
function courses(count: number) {
  const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
  const attitude: IAutoMovieStagedCurve = {
    kind: "attitude", width: 4, times,
    coefficients: Float64Array.from({ length: 16 * count }, (_, i) => i % 16 === 12 ? 1 : 0),
  };
  const place: IAutoMovieStagedCurve = {
    kind: "place", width: 3, times,
    coefficients: Float64Array.from({ length: 12 * count }, (_, i) =>
      i % 12 === 0 ? i / 12 : i % 12 === 1 ? 1 : 0),
  };
  const scalar: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times,
    coefficients: Float64Array.from({ length: 4 * count }, (_, i) =>
      i % 4 === 0 ? i / 4 : i % 4 === 1 ? 1 : 0),
  };
  return { attitude, place, scalar };
}

describe("Work needed by a stated course", () => {
  test.each([8, 16])("%i upright pieces need no restart or copied output", (count) => {
    const { attitude } = courses(count);
    const typedProto = Object.getPrototypeOf(Float64Array.prototype) as Float64Array;
    const ownSlice = Object.getOwnPropertyDescriptor(typedProto, "slice")!;
    const rawSlice = ownSlice.value as (this: Float64Array, ...args: unknown[]) => Float64Array;
    let copies = 0;
    Object.defineProperty(typedProto, "slice", {
      ...ownSlice,
      value(this: Float64Array, ...args: unknown[]): Float64Array {
        ++copies;
        return Reflect.apply(rawSlice, this, args);
      },
    });
    try {
      const cleared = clearTurns(attitude);
      assert.equal(cleared.curve, attitude);
      assert.equal(cleared.passed, null);
      assert.equal(cleared.undecided, null);
      assert.equal(copies, 0);
    } finally {
      Object.defineProperty(typedProto, "slice", ownSlice);
    }
  });

  test.each([8, 16])("%i level pieces need only the first moving frame", (count) => {
    const { place, attitude } = courses(count);
    let speeds = 0;
    let frames = 0;
    const axes = findFrameAxes(
      { ...place, get coefficients() { ++speeds; return place.coefficients; } },
      { ...attitude, get coefficients() { ++frames; return attitude.coefficients; } },
      0,
    );
    assert.deepEqual(axes, { forward: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 } });
    assert.ok(speeds <= 9 * count);
    assert.equal(frames, 1);
  });

  test.each([8, 16])("%i equal acceleration lines share crossing equations", (count) => {
    const { scalar } = courses(count);
    // Each non-zero-constant cubic root solve in fadeSecond maps polynomialUnitRoots outputs via Array.prototype.map.
    const smooth = watchHost(Array.prototype, "map", () =>
      fadeSecond(scalar, 0, { value: 1, rate: 0 }, 6, 0.25, count));
    assert.ok(Math.abs(smooth.value - 1) < 1e-12);
    assert.ok(smooth.calls.length > 0 && smooth.calls.length <= 5 * count + 1, `expected in (0, ${5 * count + 1}] cubic solves, got ${smooth.calls.length}`);

    // Positive control: alternating acceleration jumps at interior knots require 2 * (count - 1) extra crossing solves.
    const jumped: IAutoMovieStagedCurve = {
      ...scalar,
      coefficients: Float64Array.from(scalar.coefficients, (value, idx) =>
        idx % 4 === 2 ? (Math.floor(idx / 4) % 2 === 0 ? 0.5 : -0.5) : value),
    };
    const stepped = watchHost(Array.prototype, "map", () =>
      fadeSecond(jumped, 0, { value: 1, rate: 0 }, 6, 0.25, count));
    assert.ok(stepped.calls.length >= smooth.calls.length + 2 * (count - 1));
  });

  test.each([8, 16])("%i increasing seconds need no insertion search", (count) => {
    const sorted = Array.from({ length: count }, (_, i) => i);
    const division = watchHost(Math, "floor", () => distinctSeconds(sorted));
    assert.equal(division.calls.length, 0);
    assert.deepEqual(division.value, sorted);
    assert.deepEqual(distinctSeconds([2, 2 + Number.EPSILON, 0, 3, 1, 1.01], 0.02), [0, 1, 2, 3]);
  });

  test.each([8, 16])("braking after %i pieces needs no acceleration arrays", (count) => {
    const { scalar } = courses(count);
    scalar.coefficients[2] = 1;
    const args = { curve: scalar, second: count, until: count + 1, soon: count + 1 };
    const expected = brakeCurve({ ...args, sharpest: 2 });
    const typedArray = Object.getPrototypeOf(Float64Array) as typeof Float64Array;
    const ownFrom = Object.getOwnPropertyDescriptor(typedArray, "from")!;
    const rawFrom = ownFrom.value as (...values: unknown[]) => unknown;
    let allocations = 0;
    let actual: ReturnType<typeof brakeCurve>;
    Object.defineProperty(typedArray, "from", {
      ...ownFrom,
      value(this: unknown, ...values: unknown[]): unknown {
        ++allocations;
        return Reflect.apply(rawFrom, this, values);
      },
    });
    try {
      actual = brakeCurve({ ...args, sharpest: null });
    } finally {
      Object.defineProperty(typedArray, "from", ownFrom);
    }
    assert.equal(allocations, 0);
    assert.deepEqual(actual, expected);
  });

  test.each([8, 16])("%i spoken durations need no pair keys without a hurried row", (count) => {
    const seconds = Float64Array.from({ length: count + 1 }, (_, i) => i);
    let reads = 0;
    const rows = Array.from({ length: count }, (_, duration) => ({
      duration, get from() { ++reads; return duration; }, to: duration + 1,
      least: 0, most: 1, own: true, layer: 1, wish: 1, target: 1, weight: 1,
    }));
    assert.deepEqual(hurriedRows(rows, seconds, 0), new Int32Array());
    assert.equal(reads, 0);
    const bound = { ...rows[0]!, duration: count, layer: 3, least: 1, most: 2 };
    assert.deepEqual(hurriedRows([bound, ...rows], seconds, 0), new Int32Array());
    assert.deepEqual(hurriedRows([bound, ...rows.slice(1)], seconds, 0), Int32Array.of(count));
  });
});
