import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import type { ITrack } from "./ITrack";
import { layTrack } from "./layTrack";
import { listOverTerms } from "./listOverTerms";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { readTerm } from "./readTerm";
import { sumTerms } from "./sumTerms";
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

/**
 * The place of hips over 1.25 m in three steps and a closing one, higher by 2 cm where a foot passes.
 *
 * @param periods Seconds of each step. For the first 22 percent of the next one both feet bear.
 * @param waits Whether each passage sets out at its departure and not on the way of the landing before.
 */
function walkPlace(periods: readonly number[], waits: boolean) {
  const [lead, both, way, rise] = [0.35, 0.22, 1.25, 0.02];
  const landings = [0, way / 3, (2 * way) / 3, way, way];
  let off = lead;
  let before = 0;
  const steps = periods.map((period, i) => {
    const swing = (1 - both) * period;
    const [from, to] = [landings[i]!, landings[i + 1]!];
    const one = { off, from, to, prior: before, mid: off + swing / 2, land: off + swing };
    before = one.land;
    off += period;
    return one;
  });
  const marks = steps.flatMap(({ off, from, to, mid, land }) => [
    { off, second: mid, value: Float64Array.of(0, from === to ? 0 : rise, (from + to) / 2), passes: from < to },
    { off: null, second: land, value: Float64Array.of(0, 0, to), passes: from < to && to < way },
  ]);
  const findings: StagedFinding[] = [];
  const { curve } = layTrack({
    name: "hips", kind: "place", start: 0, value: new Float64Array(3), rate: new Float64Array(3), over: [], tolerance: 1e-3,
    targets: marks.map(({ off, second, value }, number) => {
      const last = marks[number - 1]?.second;
      const overlapped = last === undefined ? lead : last - 0.2 * (second - last);
      return {
        number, second, value, rate: null, step, through: [], bows: false, beside: [],
        time: { begin: waits && off !== null ? off : overlapped, peak: step.peak, share: null, stop: null },
      };
    }),
  }, new Set(), findings);
  assert.deepEqual(findings, []);
  assert.ok(curve);
  const terms = listOverTerms(curve);
  return { marks, steps, rise, read: (second: number, side: "left" | "right" = "right") => sumTerms(terms, 3, second, side) };
}

test.each([
  [[0.55, 0.55, 0.55, 0.55]],
  [[0.55, 0.7, 0.48, 0.61]],
])("hips pass each halfway and landing place of a walk whose steps take %j s without a stop", (periods) => {
  const { marks, steps, rise, read } = walkPlace(periods, false);
  for (const { second, value, passes } of marks) {
    const [left, right] = [read(second, "left"), read(second, "right")];
    for (const [c, wanted] of value.entries()) {
      assert.ok(Math.abs(left.values[c]! - wanted) < 1e-9, `${second} s, ${c}: ${left.values[c]}`);
      assert.ok(Math.abs(right.values[c]! - wanted) < 1e-9, `${second} s, ${c}: ${right.values[c]}`);
      // Both halves of a passage share one tangent.
      assert.ok(Math.abs(left.rates[c]! - right.rates[c]!) < 1e-9, `${second} s, ${c}`);
    }
    if (passes) assert.ok(left.rates[2]! > 0.01, `${second} s at ${left.rates[2]} m/s`);
    else assert.ok(left.rates.every((rate) => Math.abs(rate) < 1e-9), `${second} s does not rest`);
  }
  let ahead = 0;
  const end = marks.at(-1)!.second;
  for (let i = 0; i <= 512; ++i) {
    const [, y, z] = read((end * i) / 512).values;
    assert.ok(z! >= ahead - 1e-9, `back from ${ahead} to ${z}`);
    ahead = z!;
    assert.ok(y! > -0.001 && y! < rise + 0.001, `${y} m high`);
  }
  // A constant speed from landing to landing is farther than halfway at the passage, by more than the spread of 4 cm.
  const off = steps.slice(1, 3).map(({ from, to, prior, mid, land }) => Math.abs((mid - prior) / (land - prior) - 0.5) * (to - from));
  assert.ok(Math.max(...off) > 0.04, off.join());
});

test("hips whose passage sets out only at the departure stand while both feet bear", () => {
  const { steps, read } = walkPlace([0.55, 0.55, 0.55, 0.55], true);
  for (const { off, from, prior } of steps.slice(1))
    for (const second of [prior, (prior + off) / 2, off]) {
      const { values, rates } = read(second);
      assert.ok(Math.abs(values[2]! - from) < 1e-9 && Math.abs(rates[2]!) < 1e-9, `${second} s: ${values[2]}`);
    }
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
