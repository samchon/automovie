import { nclose } from "@automovie/config";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { followMeasure } from "../motion-addition/followMeasure";
import type { IJointStretch } from "./IJointStretch";
import { cubicFaults } from "./cubicFaults";
import { cubicLevels } from "./cubicLevels";
import { cutAnswer } from "./cutAnswer";
import { followTable } from "./followTable";
import { isolateTableBorders } from "./isolateTableBorders";
import { keepsCubicLevel } from "./keepsCubicLevel";
import { pushCurve } from "./pushCurve";
import { swingFaults } from "./swingFaults";
import { tableFaults } from "./tableFaults";
import { tellFaults } from "./tellFaults";

/** Cubics that rise, fall, turn within the piece, turn beyond it and stand. */
const CUBICS: readonly (readonly [number, number, number, number])[] = [
  [0, 1, 0, 0], [2, -3, 0, 0], [0, 4, -4, 0], [1, 0, 3, -2], [0, 6, -15, 10], [-5, 0.1, 0.1, 0.1], [3, 0, 0, 0],
];

test("a level is listed wherever the cubic passes it, and only there", (): void => {
  const { cubicValue } = AutoMovieGeometryCubicPieceOperations;
  const met: Set<number> = new Set();
  for (const seconds of [0.25, 1, 4])
    for (const cubic of CUBICS) {
      // The piece stands behind another one in its curve.
      const coefficients: Float64Array = Float64Array.of(9, 9, 9, 9, ...cubic);
      const at = (second: number): number => cubicValue(coefficients, 4, second);
      const count: number = 2_000;
      for (const level of [-6, -4.99, -1, 0.37, 0.9, 1.5, 2.99, 3.01, 40]) {
        const found: readonly number[] = cubicLevels(coefficients, seconds, level, 4);
        met.add(found.length);
        const slope: number = Math.abs(cubic[1]) + 2 * Math.abs(cubic[2]) * seconds + 3 * Math.abs(cubic[3]) * seconds * seconds;
        for (const second of found) assert.ok(second > 0 && second < seconds && Math.abs(at(second) - level) < 1e-6 * (1 + slope));
        // Whoever changes the side between two near seconds passes the level between them.
        for (let step: number = 1; step <= count; ++step) {
          const [from, to] = [((step - 1) * seconds) / count, (step * seconds) / count];
          if ((at(from) - level) * (at(to) - level) >= 0) continue;
          assert.ok(found.some((second) => second >= from - 1e-6 && second <= to + 1e-6), `${cubic.join()} passes ${level} between ${from} and ${to}`);
        }
      }
    }
  // Some levels are never met, and some are met once and more than once.
  assert.ok(met.has(0) && met.has(1) && met.has(2));
});

test("a turn that only touches the level is listed without isolating distant table rows", () => {
  for (const count of [1024, 2048]) {
    const centre: number = count / 2;
    const rows = Float64Array.from(Array.from({ length: count }, (_, index) =>
      [index, Math.abs(index - centre)]).flat());
    for (const crosses of [true, false]) {
      let reads: number = 0;
      let retained: number = 0;
      const counted = new Proxy(rows, {
        get(target, name) {
          if (name === "subarray")
            return (from: number, to: number): Float64Array => {
              const visited: Float64Array = target.subarray(from, to);
              retained += visited.length / 2;
              return visited;
            };
          if (name !== "length") ++reads;
          return Reflect.get(target, name, target);
        },
      });
      const leader = {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(centre + (crosses ? -0.25 : 0.25), 0.5, 0, 0),
      };
      const result = followTable(leader, counted, 0.001);
      const value: Float64Array = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, 1, "left", value);
      assert.ok(nclose(value[0]!, crosses ? 0.25 : 0.75, 0));
      assert.equal(retained, crosses ? 3 : 2);
      assert.ok(reads > 0 && reads <= (31 - Math.clz32(count)) + 3);
    }
  }
});

test("a table follower keeps sub-step motion at a translated row and a non-dyadic slope", () => {
  const gap: number = 1 / 4096;
  for (const origin of [0, 1_099_511_627_776]) {
    const table = Float64Array.of(origin - gap, -1, origin, 0, origin + 3 * gap, 1);
    for (const [begin, rate, expected] of [[gap, 0, 1 / 3], [0, gap / 2, 1 / 6], [0, -gap / 2, -0.5]] as const) {
      const leader = {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
        coefficients: Float64Array.of(origin + begin, rate, 0, 0),
      };
      const result = followTable(leader, table, 0.001);
      const read = new Float64Array(1);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, 1, "left", read);
      assert.equal(read[0], expected);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, 0.5, "right", read);
      assert.equal(read[0], rate === 0 ? expected : expected / 2);
    }
  }
});

test("a turn that only touches the level is listed locally before writing motion knots", () => {
  const start: number = 9_007_199_254_740_992;
  const end: number = start + 2;
  const curve = {
    kind: "scalar" as const, width: 1 as const,
    times: Float64Array.of(start, end),
    coefficients: Float64Array.of(1, -2, 1, 0),
  };
  const follower = followTable(curve, Float64Array.of(0, 0, 0.25, 0, 1, 1), 0.001);
  const pushed = pushCurve(curve, { least: -1, most: 0 }, 1, { start, end });
  assert.ok(pushed);
  // A monotone leader starts pushing only after one local second.
  const delayed = pushCurve({ ...curve, coefficients: Float64Array.of(0, 1, 0, 0) },
    { least: -1, most: 0 }, 0, { start, end });
  assert.ok(delayed);
  const values: Float64Array = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(delayed, start, "right", values);
  assert.equal(values[0], 0);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(delayed, end, "left", values);
  assert.equal(values[0], 1);
  for (const result of [follower, pushed]) {
    assert.deepEqual(Array.from(result.times), [start, end]);
    const point: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, start, "right", point);
    assert.equal(point[0], 1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(result, end, "left", point);
    assert.equal(point[0], result === pushed ? 0 : 1);
  }
});

test("a turn that only touches the level is carried through a hidden first step of a longer push", () => {
  const start: number = 9_007_199_254_740_992;
  const end: number = start + 4;
  const leader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(start, end),
    coefficients: Float64Array.of(1, -2, 1, 0),
  };
  // At offset one the upper bound reaches zero and leaves the follower
  // standing there. Offset two is readable even though one is not.
  const pushed = pushCurve(leader, { least: -10, most: 0 }, 1, { start, end });
  assert.ok(pushed);
  assert.deepEqual(Array.from(pushed.times), [start, start + 2, end]);
  const follower = followTable(leader, Float64Array.of(0, 0, 0.25, 0, 1, 1), 0.001);
  const values: Float64Array = new Float64Array(1);
  for (const [time, expected] of [[start, 1], [start + 2, 0], [end, 0]] as const) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(pushed, time, time === end ? "left" : "right", values);
    assert.equal(values[0], expected);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(follower, time, time === end ? "left" : "right", values);
    assert.equal(values[0], 1);
  }
});

test("a turn that only touches the level is listed", (): void => {
  // It rises to 1 at half a second and falls again.
  const found: readonly number[] = cubicLevels(Float64Array.of(0, 4, -4, 0), 1, 1);
  assert.deepEqual(found, [0.5]);
  assert.deepEqual(cubicLevels(Float64Array.of(0, 4, -4, 0), 1, 1.001), []);
});

test("a turn that only touches the level is listed separately from two close roots", () => {
  const curve: Float64Array = Float64Array.of(1, -2, 1, 0);
  const delta: number = 1 / 4_294_967_296;
  const level: number = delta * delta;
  const cuts: readonly number[] = cubicLevels(curve, 2, level);
  assert.equal(cuts.length, 2);
  assert.ok(nclose(cuts[0]!, 1 - delta, 0) && nclose(cuts[1]!, 1 + delta, 0));
  assert.ok(keepsCubicLevel(curve, 2, 0, "least"));
  assert.ok(!keepsCubicLevel(curve, 2, level, "least"));
  assert.ok(keepsCubicLevel(curve, 2, 1, "most"));
  // The solve keeps its rounding allowance independent of the strict range question.
  const bounds = { least: level, most: Infinity, tolerance: 0, scale: 1, unit: "m" as const };
  assert.equal(cubicFaults(curve, 0, 2, bounds).length, 0);
  const [miss] = cubicFaults(curve, 0, 2, { ...bounds, least: 0.25 });
  assert.ok(miss && miss.interval.start > 0.5 && miss.interval.end < 1.5);
  assert.equal(miss.worst, 1);
  assert.equal(miss.remains.value, -0.25);
  const start: number = 9_007_199_254_740_992;
  const [shifted] = cubicFaults(curve, start, 2, { ...bounds, least: 0.25 });
  assert.ok(shifted && shifted.interval.start === start && shifted.interval.end === start + 2);
  assert.equal(shifted.remains.value, -0.25);
  assert.equal(shifted.worst, null);
  assert.deepEqual(shifted.local?.extreme, [1, -0.25, 0]);
  assert.equal(shifted.local?.crossings.length, 2);
  const result = tellFaults({
    of: { type: "limit", body: "rail", part: "slide", field: "range", limit: { unit: "m", value: 0.25 } },
    statement: -1, bodies: [0], reads: [],
  }, { start: 0, end: start + 2 }, { missing: null, faults: [miss, shifted] });
  assert.deepEqual(result.violations.map(({ worst }) => worst), [1]);
  assert.deepEqual(result.untested.map(({ interval }) => interval), [shifted.interval]);
  assert.deepEqual(result.untested[0]!.local, shifted.local);
  const [both] = cubicFaults(curve, start, 2, { ...bounds, least: 2, tolerance: 0.125 });
  assert.ok(both);
  assert.equal(both.worst, start);
  assert.equal(both.remains.value, -1);
  assert.deepEqual(both.local?.extreme, [1, -2, 0]);
});

test("a turn that only touches the level is listed without rounding away the open side of equality", () => {
  // 1 + t / 2^54 rounds to 1 everywhere. The solve's allowance is exactly
  // 2^-44, so each t > 0 exceeds the allowed level despite that rounding.
  const free = 1 / 17_592_186_044_416;
  for (const sign of [-1, 1]) {
    const bounds = {
      most: sign > 0 ? 1 - free : Infinity,
      least: sign < 0 ? free - 1 : -Infinity,
      tolerance: 0, scale: 1, unit: "m" as const,
    };
    const constant = Float64Array.of(sign, 0, 0, 0);
    assert.deepEqual(cubicFaults(constant, 0, 1, bounds), []);
    const rising = Float64Array.of(sign, sign * Number.EPSILON / 4, 0, 0);
    const [fault] = cubicFaults(rising, 0, 1, bounds);
    assert.ok(fault && fault.worst === null);
    assert.deepEqual(fault.local?.signs, [0, sign, sign]);
    const open = tellFaults({
      of: { type: "limit", body: "rail", part: "slide", field: "range", limit: { unit: "m", value: sign * (1 - free) } },
      statement: -1, bodies: [0], reads: [],
    }, { start: 0, end: 1 }, { missing: null, faults: [fault] });
    assert.equal(cutAnswer()(open, 1, 0.5), null);
  }
});

test("a turn that only touches the level is listed across small and large table clocks", () => {
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  const tiny = 1 / 2_147_483_648;
  const start = 9_007_199_254_740_992;
  const linear = {
    kind: "scalar" as const, width: 1 as const,
    times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 1, 0, 0),
  };
  const early = followTable(linear, Float64Array.of(0, 0, tiny, 1, 1, 1), 0.001);
  const sample = new Float64Array(1);
  readStagedCurve(early, 0, "right", sample);
  assert.equal(sample[0], 0);
  readStagedCurve(early, tiny / 2, "right", sample);
  assert.equal(sample[0], 0.5);
  const late = followTable({ ...linear, times: Float64Array.of(start, start + 4) },
    Float64Array.of(0, 0, 2, 2, 4, 2), 0.001);
  assert.deepEqual([...late.times], [start, start + 2, start + 4]);
  const hidden = followMeasure({
    ...linear, times: Float64Array.of(start, start + 2), coefficients: Float64Array.of(1, -2, 1, 0),
  }, [{ at: 0.25, factor: 0 }, { at: 1, factor: 1 }], start, start + 2);
  for (const side of ["left", "right"] as const) {
    readStagedCurve(hidden, side === "left" ? start + 2 : start, side, sample);
    assert.equal(sample[0], 1);
  }
});

test("a turn that only touches the level is listed with the same translated table residual at solve and report", () => {
  const gap = 1 / 4096;
  for (const origin of [0, 1_099_511_627_776]) {
    const rows = Float64Array.of(origin, 0, origin + 3 * gap, 1);
    const other = Float64Array.of(origin + gap, 0, 0, 0);
    const bounds = { least: 0, most: Infinity, tolerance: 0, scale: 1, unit: "m" as const };
    const ask = (value: number) => tableFaults({
      start: 0, seconds: 1, curves: [Float64Array.of(value, 0, 0, 0), other],
    }, rows, 2, 1, bounds);
    assert.deepEqual(ask(1 / 3), []);
    const [miss] = ask(0.25);
    assert.ok(miss);
    assert.equal(miss.worst, 0);
    assert.equal(miss.remains.value, 0.25 - 1 / 3);
  }
});

test("projected cubic table rows retain the last representable step before a knot", () => {
  const amount = 9_007_199_254_740_992;
  const leader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(amount, -amount, 0, 0),
  };
  const rows = Float64Array.of(0, 0.25, 1, 1.25);
  const value = new Float64Array(1);
  for (const curve of [
    followTable(leader, rows, 0.001),
    followMeasure(leader, [{ at: 0, factor: 0.25 }, { at: 1, factor: 1.25 }], 0, 1),
  ]) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, 1 - Number.EPSILON / 2, "right", value);
    assert.equal(value[0], 1.25);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, 1, "left", value);
    assert.equal(value[0], 0.25);
  }
  const faults = tableFaults({
    start: 0, seconds: 1, curves: [Float64Array.of(1.25, 0, 0, 0), leader.coefficients],
  }, rows, 2, 1, { least: -Infinity, most: 0, tolerance: 0, scale: 1, unit: "m" });
  assert.deepEqual(faults.map((fault) => [fault.worst, fault.remains.value]), [[1, 1]]);
});

test("projected cubic table corners keep their rates across both sides of a third", () => {
  const curve = followTable({
    kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 3, 0, 0),
  }, Float64Array.of(0, 0, 1, 0, 3, 2), 0.001);
  const value = new Float64Array(1);
  const left = new Float64Array(1);
  const right = new Float64Array(1);
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  assert.ok(curve.times.length > 2);
  for (const second of curve.times.slice(1, -1)) {
    readStagedCurve(curve, second, "left", value, left);
    readStagedCurve(curve, second, "right", value, right);
    assert.ok(Math.abs(left[0]! - right[0]!) < 1e-10);
  }
  readStagedCurve(curve, 1 / 3, "right", value);
  assert.ok(Math.abs(value[0]!) <= 0.001);
});

test("projected cubic push switches preserve the offset after rounding in either direction", () => {
  const start = 9_007_199_254_740_992;
  const end = start + 8;
  const value = new Float64Array(1);
  for (const threshold of [3, 5]) {
    const curve = pushCurve({
      kind: "scalar", width: 1, times: Float64Array.of(start, end), coefficients: Float64Array.of(0, 1, 0, 0),
    }, { least: -threshold, most: 0 }, 0, { start, end });
    assert.ok(curve);
    for (const offset of [0, 2, 4, 6, 8])
      for (const side of ["left", "right"] as const) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, start + offset, side, value);
        assert.equal(value[0], Math.max(0, offset - threshold));
      }
  }
});

test("projected cubic allowances scale an overflowing sum without dropping a readable violation", () => {
  const large = Number.MAX_VALUE;
  const bounds = { least: -Infinity, most: 0, tolerance: 0, scale: 1, unit: "m" as const };
  const [fault] = cubicFaults(Float64Array.of(large, -large, 0, 0), 0, 1, bounds);
  assert.ok(fault && fault.worst === 0 && fault.remains.value === large);
  const [overflow] = cubicFaults(Float64Array.of(large, 0, 0, 0), 0, 1, { ...bounds, most: -large });
  assert.ok(overflow && overflow.worst === null && overflow.weight === 0);
});

test("projected cubic swing peaks choose an actual violating endpoint before giving up", () => {
  const start = 9_007_199_254_740_992;
  const range = { least: -1, most: 1 };
  for (const amount of [0.8, 0.6]) {
    const rise = 0.9 - amount;
    const faults = swingFaults({
      start, seconds: 2, curves: [Float64Array.of(amount, 2 * rise, -rise, 0), Float64Array.of(amount, 0, 0, 0)],
    }, { ranges: [range, range], allowance: 0.01, shortest: 0.001 });
    assert.ok(faults.length > 0);
    assert.equal(faults[0]!.worst, amount === 0.8 ? start : null);
  }
});

test("a miss that is greatest at the end of a piece is told at that knot and never one step of the clock before", () => {
  const bounds = { least: -1, most: 1, tolerance: 0, scale: 1, unit: "deg/s2" as const };
  // The first of four equal parts of 0.35 s. The rest of it is rounded to less than what is left.
  const start = 0.0875;
  const end = 0.35;
  const seconds = end - start;
  assert.equal(start + seconds, end);
  for (const sign of [-1, 1]) {
    const ask = (rate: number, bend: number) =>
      cubicFaults(Float64Array.of(2 * sign, sign * rate, sign * bend, 0), start, seconds, bounds);
    // One step of the clock is less than the rounding of this value.
    for (const [rate, bend] of [[0.25, 0], [1, 0], [0, 1]] as const) {
      const [miss, ...others] = ask(rate, bend);
      assert.deepEqual(others, []);
      assert.equal(miss!.worst, end);
      assert.deepEqual(miss!.interval, { start, end });
    }
    // The earlier one of two equal ends is told, as the only value of a constant is.
    assert.equal(ask(0, 0)[0]!.worst, start);
    assert.equal(ask(-1, 0)[0]!.worst, start);
    // One inside is still told between both ends.
    const inner = ask(1, -4)[0]!.worst!;
    assert.ok(nclose(inner, start + 0.125, 0));
  }
});

test("projected cubic collinear rows do not introduce an isolated chord speed", () => {
  const leader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 3, 0, 0),
  };
  const follower = followTable(leader, Float64Array.of(0, 0, 1, 1, 3, 3), 0.001);
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  for (const side of ["left", "right"] as const) {
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(follower, 1 / 3, side, value, rate);
    assert.ok(Math.abs(value[0]! - 1) <= 0.001);
    assert.ok(Math.abs(rate[0]! - 3) < 1e-10);
  }
});

test("tableFaults skips row isolation when conservative hull stays inside bounds and matches prepared immutable crossings", () => {
  const rawRows = Float64Array.of(0, -10, 10, 1, -5, 5, 2, -2, 2);
  let rowReads: number = 0;
  const rows = new Proxy(rawRows, {
    get(target, prop) {
      if (typeof prop === "string" && /^\d+$/.test(prop)) ++rowReads;
      return Reflect.get(target, prop, target);
    },
  });
  const leader = Float64Array.of(0, 3, -2, 1);
  // Strictly inside [-2, +2] over the whole leader sweep: zero faults, no planeFaults scan.
  const insideStretch: IJointStretch = {
    start: 0, seconds: 1, curves: [Float64Array.of(0, 0, 0, 0), leader],
  };
  assert.deepEqual(
    tableFaults(insideStretch, rows, 3, 1, { least: 0, most: Infinity, tolerance: 0.01, scale: 1, unit: "deg" }),
    [],
  );
  assert.deepEqual(
    tableFaults(insideStretch, rows, 3, 2, { least: -Infinity, most: 0, tolerance: 0.01, scale: 1, unit: "deg" }),
    [],
  );
  const insideReads: number = rowReads;
  assert.ok(insideReads > 0);

  // Positive demand control: follower breaches both lower and upper bounds over a cubic leader.
  // Preparing immutable borders once produces bit-for-bit identical ordered faults on both bounds
  // while performing fewer row reads than isolating independently for each bound.
  const breachBoth: IJointStretch = {
    start: 0, seconds: 1, curves: [Float64Array.of(-12, 16, 0, 0), leader],
  };
  const lowBounds = { least: 0, most: Infinity, tolerance: 0.01, scale: 1, unit: "deg" as const };
  const highBounds = { least: -Infinity, most: 0, tolerance: 0.01, scale: 1, unit: "deg" as const };
  rowReads = 0;
  const directLow = tableFaults(breachBoth, rows, 3, 1, lowBounds);
  const directHigh = tableFaults(breachBoth, rows, 3, 2, highBounds);
  const directReads: number = rowReads;
  assert.ok(directLow.length > 0 && directHigh.length > 0);

  rowReads = 0;
  const preparedBorders = isolateTableBorders(leader, 1, rows, 3);
  const sharedLow = tableFaults(breachBoth, rows, 3, 1, lowBounds, false, preparedBorders);
  const sharedHigh = tableFaults(breachBoth, rows, 3, 2, highBounds, false, preparedBorders);
  const sharedReads: number = rowReads;
  assert.deepEqual(sharedLow, directLow);
  assert.deepEqual(sharedHigh, directHigh);
  assert.ok(sharedReads < directReads, `expected prepared crossings to read fewer rows (${sharedReads} vs ${directReads})`);
});

test("followTable skips root isolation on constant pieces and matches prepared immutable crossings across columns", () => {
  const rows1 = Float64Array.of(0, -10, 1, -5, 2, -2);
  const rows2 = Float64Array.of(0, 10, 1, 5, 2, 2);
  const combined = Float64Array.of(0, -10, 10, 1, -5, 5, 2, -2, 2);
  // Constant leader sitting directly on a table row (0) produces exact constant follower.
  const constantLeader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 0, 0, 0),
  };
  const constOut = followTable(constantLeader, rows1, 0.001);
  const sample = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(constOut, 0.5, "right", sample);
  assert.equal(sample[0], -10);

  // Non-constant cubic leader: immutable crossings prepared once produce bit-for-bit identical curves for both columns.
  const cubicLeader = {
    kind: "scalar" as const, width: 1 as const, times: Float64Array.of(0, 1),
    coefficients: Float64Array.of(0, 3, -2, 1),
  };
  const prepared = [isolateTableBorders(cubicLeader.coefficients, 1, combined, 3)];
  assert.deepEqual(followTable(cubicLeader, rows1, 0.001, undefined, prepared), followTable(cubicLeader, rows1, 0.001));
  assert.deepEqual(followTable(cubicLeader, rows2, 0.001, undefined, prepared), followTable(cubicLeader, rows2, 0.001));
});
