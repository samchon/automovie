import assert from "node:assert/strict";
import { test } from "vitest";

import type { ITrack } from "./ITrack";
import { buildStepSystem } from "./buildStepSystem";
import { placeRate } from "./placeRate";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { solveSizes } from "./solveSizes";
import { sumTerms } from "./sumTerms";
import { writeSum } from "./writeSum";

test.each([1, 32, 64])("%i steps retain the dense answer and only read the spans they reach", (count) => {
  const step = prepareUnitStep(0.5);
  const one = Float64Array.of(1);
  for (const overlap of [0, 0.25, count]) {
    const begins = Array.from({ length: count }, (_, k) => Math.max(0, k - overlap));
    const targets: ITrack.ITarget[] = begins.map((begin, number) => ({
      number, second: number + 1, value: Float64Array.of(number + 1),
      rate: overlap && number % 3 === 1 ? Float64Array.of(0.5) : null,
      step, through: [], beside: [], bows: false, time: { begin, peak: 0.5, share: 1, stop: null },
    }));
    const asked = targets.map(({ rate }) => rate);
    const columns = begins.flatMap((begin, k) => {
      const span = k + 1 - begin;
      const move = { k, parts: [placeStep(step, begin, span, 1, one)] };
      return asked[k] ? [move, { k, parts: placeRate(step, begin, span, one) }] : [move];
    });
    let reads = 0;
    const counted = columns.map(({ k, parts }) => ({
      k, parts: parts.map((part) => ({
        ...part, get coefficients() { ++reads; return part.coefficients; },
      })),
    }));
    const { rows, right, band } = buildStepSystem(targets, counted, begins, begins.map(() => one), asked);
    if (overlap === 0) {
      assert.equal(rows.reduce((sum, row) => sum + row.length, 0), count);
      assert.equal(reads, count);
    } else if (overlap < 1) {
      assert.ok(rows.every((row) => row.length <= 16));
      assert.ok(reads <= 6 * count);
    } else if (count > 1) {
      assert.equal(rows[0]!.length, columns.length);
      assert.ok(reads >= count * (count + 1) / 2);
    }
    const dense: number[][] = [];
    const rhs: Float64Array[] = [];
    let before = columns.map(() => 0);
    for (const [k, { second, rate }] of targets.entries()) {
      const read = columns.map(({ parts }) => sumTerms(parts, 1, second, "left"));
      dense.push(read.map(({ values }, c) => values[0]! - before[c]!));
      before = read.map(({ values }) => values[0]!);
      rhs.push(one.slice());
      if (rate) {
        dense.push(read.map(({ rates }) => rates[0]! * (second - begins[k]!)));
        rhs.push(Float64Array.of(rate[0]! * (second - begins[k]!)));
      }
    }
    assert.deepEqual(solveSizes(rows, right, band), solveSizes(dense, rhs));
  }
});

test.each([1, 32, 64])("writing %i successive steps visits only the current step at each bend", (count) => {
  const step = prepareUnitStep(0.5);
  let reads = 0;
  const anchors = Array.from({ length: count + 1 }, (_, second) => ({ second, value: Float64Array.of(second) }));
  const terms = anchors.slice(0, -1).map(({ second }) => {
    const placed = placeStep(step, second, 1, 1, Float64Array.of(1));
    return { ...placed, get coefficients() { ++reads; return placed.coefficients; } };
  });
  const curve = writeSum("scalar", anchors, terms, null);
  assert.ok(reads > 0 && reads <= 6 * count, `${reads} coefficient accesses`);
  assert.equal(curve.times.length, 3 * count + 1);
  for (let i = 0; i < count; ++i) assert.equal(curve.coefficients[12 * i], i);
});
