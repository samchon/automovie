import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { ITrack } from "./ITrack";
import { layTrack } from "./layTrack";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { readTerm } from "./readTerm";
import { writeSum } from "./writeSum";

const step = prepareUnitStep(0.5);

/**
 * One target each second. Count the unit steps placed for the columns of each solve.
 *
 * @param overlap Seconds by which each movement begins before the target ahead of it, one for all or one for each.
 */
function turn(
  values: readonly number[],
  overlap: number | readonly number[],
  rates: readonly (number | null)[] = [],
  over: ITrack["over"] = [],
) {
  const early = (number: number): number => typeof overlap === "number" ? overlap : overlap[number]!;
  const rateAt = (number: number): Float64Array | null => {
    const rate = rates[number] ?? null;
    return rate === null ? null : Float64Array.of(rate);
  };
  let columns: number = 0;
  const track: ITrack = {
    name: "hinge", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0), over, tolerance: 1e-3,
    targets: values.map((value, number) => ({
      number, second: number + 1, value: Float64Array.of(value), rate: rateAt(number),
      time: {
        begin: Math.max(0, number - early(number)), peak: step.peak, share: null, stop: null,
        get least(): number {
          ++columns;
          return step.low;
        },
      },
      step, through: [], bows: false, beside: [],
    })),
  };
  const findings: StagedFinding[] = [];
  const { curve, turns } = layTrack(track, new Set(), findings);
  assert.deepEqual(findings, []);
  assert.ok(curve);
  return { curve, turns, columns };
}

test.each([4, 12])("a running curve alone gives the speed check its distances at %d targets", (count) => {
  const values = Array.from({ length: count }, (_, i) => i + 1);
  const running = [placeStep(step, 0, 1, 1, Float64Array.of(0.25))];
  for (const rate of [null, 0]) {
    let reads = 0;
    const over = new Proxy(running, {
      get(terms, key, receiver) {
        if (key === Symbol.iterator) ++reads;
        return Reflect.get(terms, key, receiver);
      },
    });
    const { curve } = turn(values, 0, [rate], over);
    for (const second of values)
      for (const side of ["left", "right"] as const) {
        const [value, speed] = readTerm(curve, second, side);
        assert.ok(Math.abs(value - second) < 1e-12);
        assert.ok(Math.abs(speed) < 1e-12);
      }
    assert.equal(reads, 1);
  }
});

test("an overlapping reversal releases the next stop on both sides", () => {
  for (const sign of [-1, 1]) {
    const { curve } = turn([10, -30, -20].map((value) => sign * value), 0.2);
    for (const [second, expected] of [[1, 10], [2, -30], [3, -20], [4, -20]] as const)
      for (const side of ["left", "right"] as const) {
        const [value, rate] = readTerm(curve, second, side);
        assert.ok(Math.abs(value - sign * expected) < 1e-9, `${second} ${side} value ${value}`);
        assert.ok(Math.abs(rate) < 1e-9, `${second} ${side} rate ${rate}`);
      }
  }
});

test.each([0, 4])("a stated rate of %d at the middle target releases the next stop on both sides", (rate) => {
  for (const sign of [-1, 1]) {
    // The third movement begins with the second one, so it overlaps all of it.
    const { curve } = turn([10, 20, 35].map((value) => sign * value), [0, 0.6, 1], [null, sign * rate, null]);
    for (const [second, expected, speed] of [[1, 10, null], [2, 20, rate], [3, 35, 0], [4, 35, 0]] as const)
      for (const side of ["left", "right"] as const) {
        const [value, found] = readTerm(curve, second, side);
        assert.ok(Math.abs(value - sign * expected) < 1e-9, `${second} ${side} value ${value}`);
        if (speed !== null)
          assert.ok(Math.abs(found - sign * speed) < 1e-9, `${second} ${side} rate ${found}`);
      }
  }
});

test("two successive steps at rest need one set of columns", (): void => {
  const { curve, turns, columns } = turn([1, 2], 0);
  assert.deepEqual(turns, []);
  const anchors = [0, 1, 2].map((second) => ({ second, value: Float64Array.of(second) }));
  const terms = [0, 1].map((begin) => placeStep(step, begin, 1, 1, Float64Array.of(1)));
  assert.deepEqual(curve, writeSum("scalar", anchors, terms, null));
  assert.equal(columns, 2);
  for (const side of ["left", "right"] as const)
    for (const second of [0, 1, 2]) {
      const [place, speed] = readTerm(curve, second, side);
      assert.ok(Math.abs(place - second) < 1e-12);
      assert.ok(Math.abs(speed) < 1e-12);
    }
});

test("an overlapping reversal still adjusts its shares after the first solve", (): void => {
  const { curve, turns, columns } = turn([1, 0], 0.2);
  assert.deepEqual(turns, [0]);
  assert.ok(Math.abs(evaluateStagedCurve(curve, 1, 0)[0]! - 1) < 1e-12);
  assert.ok(Math.abs(evaluateStagedCurve(curve, 2, 0)[0]!) < 1e-12);
  assert.equal(columns, 4);
});

test("the fourth and fifth targets can still affect a hinge before a cut at 1.5 s", (): void => {
  const before = (count: number, overlap: number): readonly number[] => {
    const { curve } = turn([10, 20, 30, 40, 50].slice(0, count), overlap);
    for (let second = 1; second <= count; ++second) {
      const [left, before] = readTerm(curve, second, "left");
      const [right, after] = readTerm(curve, second, "right");
      assert.ok(Math.abs(left - 10 * second) < 1e-10 && Math.abs(right - left) < 1e-10);
      assert.ok(Math.abs(before - after) < 1e-10);
      if (overlap === 0 || second === count) assert.ok(Math.abs(after) < 1e-10);
      else assert.ok(after > 0);
    }
    return [0.5, 1, 1.5].map((second) => evaluateStagedCurve(curve, second, 0)[0]!);
  };
  assert.deepEqual(before(3, 0), before(5, 0));
  assert.notDeepEqual(before(3, 0.2), before(5, 0.2));
});
