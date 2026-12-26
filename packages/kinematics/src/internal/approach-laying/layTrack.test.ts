import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { layTrack } from "./layTrack";
import { placeRate } from "./placeRate";
import { placeStep } from "./placeStep";
import { prepareUnitStep } from "./prepareUnitStep";
import { readTerm } from "./readTerm";
import { shareForRate } from "./shareForRate";
import { shareForWay } from "./shareForWay";
import { solveSizes } from "./solveSizes";
import { stepProduct } from "./stepProduct";
import { sumTerms } from "./sumTerms";

test.each([0.35, 0.5, 0.65])("a full eased step with peak %d ends at zero speed", (peak) => {
  const step = prepareUnitStep(peak);
  // A step starts and finishes at rest, however its cubic coefficients round.
  const share = shareForRate(step, 0);
  const [value, rate] = readTerm(step, share, "left");
  assert.ok(Math.abs(share - 1) <= 1e-12, `peak ${peak} stops at share ${share}`);
  assert.ok(Math.abs(value - 1) <= 1e-12 && Math.abs(rate) <= 1e-12);
  const passing = shareForRate(step, 1);
  const [done, speed] = readTerm(step, passing, "left");
  assert.ok(passing < 1 && Math.abs(speed - done / passing) <= 1e-9);
  assert.ok(shareForRate(step, -1) < 1);
});

test.each([10, -10, 0.1, -0.1])("a single step of %d from rest to rest stays at its target at any clock origin", (distance) => {
  const failures: string[] = [];
  const step = prepareUnitStep(0.5);
  for (const start of [0, 1, 2]) {
    const second = start + 1;
    const placedRate = readTerm(placeStep(step, start, 1, 1, Float64Array.of(1)), second, "left")[1];
    for (const share of [null, 1]) {
      const findings: StagedFinding[] = [];
      const { curve } = layTrack({
        name: "turn", kind: "scalar", start, value: Float64Array.of(0), rate: Float64Array.of(0),
        over: [], tolerance: 1e-3,
        targets: [{
          number: 0, second, value: Float64Array.of(distance), rate: Float64Array.of(0),
          time: { begin: start, peak: step.peak, share, stop: null }, step, through: [], bows: false, beside: [],
        }],
      }, new Set(), findings);
      assert.deepEqual(findings, []);
      assert.ok(curve);
      // An explicit zero final rate and a free choice of timing agree with finishing the step.
      for (const at of [second, second + 0.1, second + 1]) {
        const value = evaluateStagedCurve(curve, at, 0)[0]!;
        const rate = evaluateStagedCurve(curve, at, 1)[0]!;
        if (!(Math.abs(value - distance) <= 1e-9 && Math.abs(rate) <= 1e-9))
          failures.push(`from ${start} with share ${share} at ${at} got ${value}, rate ${rate}, last knot ${curve.times.at(-1)}, unit rate ${readTerm(step, 1, "left")[1]}, placed ${placedRate}`);
      }
    }
  }
  assert.deepEqual(failures, []);
});

test.each([1e-9, 1e-4, 0.01])("a target that is met at %d times the mean speed against the way is met almost as one at rest", (against) => {
  const step = prepareUnitStep(0.5);
  const laid = (rate: number): readonly number[] => {
    const { curve } = layTrack({
      name: "slide", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0), over: [], tolerance: 1e-3,
      targets: [{
        number: 0, second: 1, value: Float64Array.of(1), rate: Float64Array.of(rate),
        time: { begin: 0, peak: step.peak, share: null, stop: null }, step, through: [], bows: false, beside: [],
      }],
    }, new Set(), []);
    assert.ok(curve);
    return Array.from({ length: 21 }, (_, at) => evaluateStagedCurve(curve, at / 20, 0)[0]!);
  };
  const rest = laid(0);
  const apart = Math.max(...laid(-against).map((value, at) => Math.abs(value - rest[at]!)));
  assert.ok(apart <= against, `${apart} of the way apart`);
});

test.each([1, -1])("clock scaling preserves a rest target and its stationary tail in direction %d", (sign) => {
  const failures: string[] = [];
  const step = prepareUnitStep(0.5);
  const one = Float64Array.of(1);
  const share = shareForRate(step, 0);
  const against = shareForRate(step, -1);
  for (const [start, span] of [[0, 1], [1, 1], [0.25, 0.5], [0.5, 2]] as const) {
    const second = start + span;
    const columns = [
      [placeStep(step, start, span, share, one)],
      placeRate(step, start, span, one),
    ].map((parts) => sumTerms(parts, 1, second, "left"));
    // A rate term cancelling only roundoff at a full step must not
    // turn the stop into an approach against the movement.
    const sizes = solveSizes([
      columns.map((term) => term.values[0]!),
      columns.map((term) => term.rates[0]! * span),
    ], [Float64Array.of(sign), Float64Array.of(0)]);
    assert.ok(typeof sizes !== "number");
    const [way, residual] = sizes;
    assert.ok(Math.abs(residual![0]!) <= 1e-12);
    const repeated = shareForWay(step, way!, way!.map((value) => value * stepProduct(step, share) + residual![0]!));
    const tails = [null, share, against].map((chosen) => {
      const findings: StagedFinding[] = [];
      const { curve } = layTrack({
        name: "slide", kind: "scalar", start, value: Float64Array.of(0),
        rate: Float64Array.of(0), over: [], tolerance: 1e-3,
        targets: [{
          number: 0, second, value: Float64Array.of(sign), rate: Float64Array.of(0),
          time: { begin: start, peak: step.peak, share: chosen, stop: null },
          step, through: [], bows: false, beside: [],
        }],
      }, new Set(), findings);
      assert.deepEqual(findings, []);
      assert.ok(curve);
      const end = evaluateStagedCurve(curve, second, 0)[0]!;
      assert.ok(Math.abs(end - sign) <= 1e-9);
      return evaluateStagedCurve(curve, second + span, 0)[0]!;
    });
    const [free, fixed, opposed] = tails;
    assert.ok(Math.abs(fixed! - sign) <= 1e-9);
    assert.ok(Math.abs(opposed! - sign) > 1e-9);
    if (!(Math.abs(free! - sign) <= 1e-9))
      failures.push(JSON.stringify({ start, span, share, residual: residual![0], repeated, against, free, fixed, opposed }));
  }
  assert.deepEqual(failures, []);
});
