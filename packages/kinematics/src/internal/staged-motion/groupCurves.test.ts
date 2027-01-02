import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsMotionPlaying } from "../../services/AutoMovieKinematicsMotionPlaying";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { playStated } from "../test/playStated";
import { evaluateGroups } from "./evaluateGroups";
import { groupCurves } from "./groupCurves";

describe("Bucketed and finger-cached staged curve groups", (): void => {
  test.each([32, 64])("a lone root clock needs no serialization or piece shuffle over %i intervals", (count) => {
    const { motion } = playStated({
      end: count, statements: [], bodies: [{ id: "arm", rig: drawRig([-1]) }],
    });
    const curves = motion.curves.slice();
    const root = motion.bodies[0]!.placements[0]!.place;
    const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
    const coefficients = new Float64Array(12 * count);
    for (let i = 0; i < count; ++i) coefficients.set([i, 1], i * 12);
    let serialized = 0;
    let slices = 0;
    Object.defineProperty(times, "join", { value(separator: string) {
      ++serialized;
      return Float64Array.prototype.join.call(times, separator);
    } });
    Object.defineProperty(coefficients, "subarray", { value(start: number, end: number) {
      ++slices;
      return Float64Array.prototype.subarray.call(coefficients, start, end);
    } });
    curves[root] = { ...curves[root]!, times, coefficients, terminal: Float64Array.of(99, 0, 0) };
    const player = acceptStaged(AutoMovieKinematicsMotionPlaying.prepare({ motion: { ...motion, curves } }));
    const sample = (second: number, side: "left" | "right") => {
      const body = player.read({ second, side, rates: true }).bodies[0]!;
      assert.ok(body.type === "present");
      return [body.frames[0], body.velocities![0]];
    };
    for (const second of [count / 2, 0, count - 0.5, 0.5])
      assert.deepEqual(sample(second, "right"), [second, 1]);
    assert.deepEqual(sample(count, "left"), [count, 1]);
    assert.deepEqual(sample(count, "right"), [99, 0]);
    assert.deepEqual({ serialized, slices }, { serialized: 0, slices: 0 });
  });

  test("unequal interior knots need no pairwise search, equal ones occupy one group", () => {
    for (const count of [32, 64]) {
      let reads = 0;
      const curves = Array.from({ length: count }, (_, i): IAutoMovieStagedCurve => {
        const times = Float64Array.of(0, (i + 1) / (count + 1), 1, 2, 3);
        const coefficients = new Float64Array(16);
        coefficients[1] = 1;
        return { kind: "scalar", width: 1, get times() { ++reads; return times; }, coefficients };
      });
      const places = Int32Array.from(curves, (_, i) => i);
      const distinct = groupCurves(curves, places, new Float64Array(count));
      assert.equal(distinct.length, count);
      assert.deepEqual(distinct.map(({ slots }) => slots[0]), [...places]);
      assert.ok(reads <= 3 * count);
      reads = 0;
      const uniform = groupCurves(curves.map(() => curves[0]!), places, new Float64Array(count));
      assert.equal(uniform.length, 1);
      assert.deepEqual(uniform[0]!.slots, places);
      assert.ok(reads <= 3 * count);
      reads = 0;
      groupCurves(curves, new Int32Array(count).fill(-1), new Float64Array(count));
      assert.equal(reads, 0);
    }
  });

  test("collapses multi-knot constant curves into still and matches locateCurvePiece on uneven knots and repeats", (): void => {
    const constantMulti: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.2, 0.7, 2),
      coefficients: Float64Array.of(3.5, 0, 0, 0, 3.5, 0, 0, 0, 3.5, 0, 0, 0),
    };
    const unevenTimes: Float64Array = Float64Array.of(0, 0.05, 0.1, 0.9, 1.0, 1.02, 2.0, 3.0);
    const coeffs: Float64Array = new Float64Array(4 * (unevenTimes.length - 1));
    for (let i: number = 0; i < unevenTimes.length - 1; ++i) {
      coeffs[4 * i] = i + 1;
      coeffs[4 * i + 1] = 0.5;
      coeffs[4 * i + 2] = -0.1;
      coeffs[4 * i + 3] = 0.02;
    }
    const repeated: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: unevenTimes,
      coefficients: coeffs,
      repeats: { count: 3, rise: Float64Array.of(2) },
    };

    const places: Int32Array = Int32Array.of(0, 1);
    const still: Float64Array = new Float64Array(2);
    const groups = groupCurves([constantMulti, repeated], places, still);
    assert.equal(still[0], 3.5);
    assert.equal(groups.length, 1);
    assert.ok(groups[0]!.invBucketWidth > 0);

    const cursor: Int32Array = new Int32Array(groups.length);
    const refVal: Float64Array = new Float64Array(1);
    const refRate: Float64Array = new Float64Array(1);
    for (const side of ["right", "left"] as const) {
      for (const second of [-0.5, 0, 0.05, 0.075, 0.9, 1.0, 1.01, 2.5, 3.0, 3.05, 6.0, 8.99, 9.0, 10]) {
        const values: Float64Array = Float64Array.from(still);
        const rates: Float64Array = new Float64Array(2);
        evaluateGroups(groups, second, side, values, rates, cursor);
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(repeated, second, side, refVal, refRate, 0);
        assert.equal(values[0], 3.5);
        assert.ok(Math.abs(values[1]! - refVal[0]!) <= 1e-12, `val mismatch at ${second} (${side})`);
        assert.ok(Math.abs(rates[1]! - refRate[0]!) <= 1e-12, `rate mismatch at ${second} (${side})`);
      }
    }
  });
});

test("one piece gives both sides of a repeated curve without copying its other knots", () => {
  for (const count of [32, 64]) {
    const times = Float64Array.from({ length: count + 1 }, (_, i) => i);
    const coefficients = new Float64Array(4 * count);
    for (let i = 0; i < count; ++i) coefficients.set([i, i % 2 ? 2 : 0, 0, 0], 4 * i);
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times, coefficients, repeats: { count: 3, rise: Float64Array.of(count) },
    };
    const places = Int32Array.of(0);
    const full = groupCurves([curve], places, new Float64Array(1));
    const cursor = Int32Array.of(0);
    for (const side of ["left", "right"] as const)
      for (const second of [-1, 0, 1, count, count + 1, 2 * count, 2 * count + 1.5, 3 * count, 3 * count + 1]) {
        const still = new Float64Array(1);
        const one = groupCurves([curve], places, still, { second, side });
        for (const group of one) {
          assert.equal(group.times.length, 2);
          assert.equal(group.coefficients.length, 4);
          assert.equal(group.coefficients.buffer, coefficients.buffer);
          assert.equal(group.bucketStart.length, 0);
        }
        // Each unit interval starts at its own integer and has alternating slopes.
        const at = Math.min(3 * count, Math.max(0, second));
        const index = Math.max(0, Math.min(3 * count - 1, side === "left" ? Math.ceil(at) - 1 : Math.floor(at)));
        const slope = index % 2 ? 2 : 0;
        const inside = side === "left" ? 0 < second && second <= 3 * count : 0 <= second && second < 3 * count;
        for (const groups of [one, full]) {
          const value = still.slice();
          const rate = new Float64Array(1);
          evaluateGroups(groups, second, side, value, rate, cursor);
          assert.equal(value[0], index + slope * (at - index));
          assert.equal(rate[0], inside ? slope : 0);
        }
      }
  }
});

test("a single pass with finite pieces keeps both sides when its total duration overflows", () => {
  const half = 2 ** 1023;
  const slope = 1 / half;
  const curve: IAutoMovieStagedCurve = {
    kind: "scalar", width: 1, times: Float64Array.of(-half, 0, half),
    coefficients: Float64Array.of(2, slope, 0, 0, 5, -slope, 0, 0),
  };
  for (const side of ["left", "right"] as const)
    for (const only of [null, { second: 0, side }]) {
      const value = new Float64Array(1);
      const rate = new Float64Array(1);
      const groups = groupCurves([curve], Int32Array.of(0), value, only);
      for (const cursor of [undefined, Int32Array.of(0), Int32Array.of(1)]) {
        evaluateGroups(groups, 0, side, value, rate, cursor);
        assert.deepEqual([value[0], rate[0]], side === "left" ? [3, slope] : [5, -slope]);
      }
    }
});

  test("the final safe pass keeps the incoming and outgoing pieces distinct", () => {
    const period = Number.EPSILON / 4;
    const unsafe = 1 / period;
    // At this index an increment and a decrement both fail to make progress.
    assert.equal(unsafe + 1, unsafe);
    assert.equal(unsafe - 1, unsafe);
    const count = Number.MAX_SAFE_INTEGER;
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, period),
      coefficients: Float64Array.of(0, 1, 0, 0),
      repeats: { count, rise: Float64Array.of(0) },
    };
    const second = (count - 1) * period;
    for (const side of ["left", "right"] as const)
      for (const only of [null, { second, side }]) {
        const value = new Float64Array(1);
        const rate = new Float64Array(1);
        const groups = groupCurves([curve], Int32Array.of(0), value, only);
        evaluateGroups(groups, second, side, value, rate);
        assert.equal(value[0], side === "left" ? period : 0);
        assert.equal(rate[0], 1);
      }
  });

  test("uniform clocks use checked O(1) arithmetic piece indexing without allocating buckets", (): void => {
    const count: number = 64;
    const times: Float64Array = Float64Array.from({ length: count + 1 }, (_, i) => 0.5 + i * 0.25);
    const coefficients: Float64Array = new Float64Array(4 * count);
    for (let i: number = 0; i < count; ++i) {
      coefficients[4 * i] = i * 2;
      coefficients[4 * i + 1] = 8;
    }
    const uniformCurve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times,
      coefficients,
    };
    const still: Float64Array = new Float64Array(1);
    const groups = groupCurves([uniformCurve], Int32Array.of(0), still);
    assert.equal(groups.length, 1);
    assert.equal(groups[0]!.bucketStart.length, 0);
    assert.equal(groups[0]!.invBucketWidth, 0);
    assert.ok((groups[0]!.invUniformStep ?? 0) > 0);

    let reads: number = 0;
    const countedTimes: Float64Array = new Proxy(times, {
      get(target, field) {
        if (typeof field === "string" && /^\d+$/.test(field)) ++reads;
        const v = Reflect.get(target, field, target);
        return typeof v === "function" ? v.bind(target) : v;
      },
    });
    const countedGroup = [{ ...groups[0]!, times: countedTimes }];
    const value: Float64Array = new Float64Array(1);
    const rate: Float64Array = new Float64Array(1);
    for (let i: number = 0; i < count; ++i) {
      const idx: number = (i * 17) % count;
      const second: number = 0.5 + idx * 0.25 + 0.1;
      evaluateGroups(countedGroup, second, "right", value, rate);
      assert.ok(Math.abs(value[0]! - (idx * 2 + 0.8)) < 1e-12);
      assert.equal(rate[0], 8);
    }
    // 4 knot reads per random seek: t0, endSecond, times[p], times[p + 1].
    assert.ok(reads <= 4 * count, `expected <= ${4 * count} knot reads, got ${reads}`);

    // Exact boundary check on both left and right sides at interior knots.
    for (const knot of [1, 16, 32, 63]) {
      const sec: number = times[knot]!;
      evaluateGroups(groups, sec, "left", value, rate);
      assert.ok(Math.abs(value[0]! - knot * 2) < 1e-12);
      evaluateGroups(groups, sec, "right", value, rate);
      assert.ok(Math.abs(value[0]! - knot * 2) < 1e-12);
    }
  });
