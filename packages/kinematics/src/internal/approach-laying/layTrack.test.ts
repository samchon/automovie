import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { countPassed } from "./countPassed";
import { layTrack } from "./layTrack";
import { placeRate } from "./placeRate";
import { placeStep } from "./placeStep";
import { prepareTermSum } from "./prepareTermSum";
import { prepareUnitStep } from "./prepareUnitStep";
import { readTerm } from "./readTerm";
import { shareForRate } from "./shareForRate";
import { shareForWay } from "./shareForWay";
import { solveSizes } from "./solveSizes";
import { stepProduct } from "./stepProduct";
import { sumTerms } from "./sumTerms";
import { writeSum } from "./writeSum";

test("curve limits keep both flags and the full debit in either piece order", () => {
  const fast = [0, 0, 3, -2]; // Speed peaks at 1.5 halfway through.
  const outside = [2, 0, 0, 0];
  const still = [0, 0, 0, 0];
  const limits = { least: -1, most: 1, speed: 1, acceleration: 6 };
  const check = (first: number[], second: number[], expected: number, speed = 1): void => {
    const debits: unknown[] = [];
    const flags = countPassed({
      kind: "scalar", width: 1, times: Float64Array.of(0, 1, 2, 3),
      coefficients: Float64Array.from([...first, ...second, ...still]),
    }, { ...limits, speed }, 0, {
      debit: (resource, count) => debits.push([resource, count]),
      reserve: () => assert.fail("No temporary buffer is needed."),
    });
    assert.equal(flags, expected);
    assert.deepEqual(debits, [["operations", 3]]);
  };
  check(still, still, 0);
  check(fast, still, 1);
  check([0, 0, 4, -4], still, 1, 4); // Acceleration alone exceeds its limit.
  check(still, outside, 2);
  check(outside, fast, 3);
  check(fast, outside, 3);
});

test.each([16, 32])("one coordinate with %i adjoining contributions reads each a bounded number of times", (count) => {
  let reads = 0;
  const step = prepareUnitStep(0.5);
  const targets = Array.from({ length: count }, (_, k) => {
    const coefficients = Float64Array.of(0, 1, 0, 0);
    return {
      number: k, second: k + 1, value: Float64Array.of(k + 1), rate: Float64Array.of(1),
      time: { begin: k, peak: step.peak, share: 1, stop: null }, step, bows: false,
      through: [{ second: k + 0.5, value: Float64Array.of(k + 0.5) }],
      beside: [{
        times: Float64Array.of(k, k + 1), sizes: Float64Array.of(1),
        get coefficients() { ++reads; return coefficients; },
      }],
    };
  });
  const findings: StagedFinding[] = [];
  const { curve } = layTrack({
    name: "wheel", kind: "scalar", start: 0, value: Float64Array.of(0), rate: Float64Array.of(0),
    over: [], tolerance: 1e-6, targets,
  }, new Set(), findings);
  assert.deepEqual(findings, []);
  assert.ok(curve);
  // Each term enters two sweeps, is read on the adjoining sides and retires once
  // in each, then supplies the coefficients for the emitted sum.
  assert.ok(reads >= count && reads <= 10 * count, String(reads));
  for (let k = 0; k <= 2 * count; ++k) {
    assert.deepEqual(evaluateStagedCurve(curve, k / 2), [k / 2]);
    assert.deepEqual(evaluateStagedCurve(curve, k / 2, 1), [1]);
  }
});

test("the sweep preserves both limits, declaration order, repeated terms and late passages", () => {
  const term = (start: number, end: number, first: number, size: number) => ({
    times: Float64Array.of(start, end), coefficients: Float64Array.of(first, 1, -0.25, 0.125),
    sizes: Float64Array.of(size, -size),
  });
  const held = term(3, 4, 1, 0.25);
  const terms = [term(1, 4, 0, 1e16), term(0, 2, 0, 1), term(1, 4, 0, -1e16), held, held];
  const read = prepareTermSum(terms, 2);
  for (const second of [0, 1, 2, 3, 4, 3, 4, 5, 6]) {
    if (second === 2) terms.push(term(1, 2, 0, -0.75));
    for (const side of ["left", "right", "left"] as const)
      assert.deepEqual(read(second, side), sumTerms(terms, 2, second, side));
  }
});

test.each([0, 0.2, 0.4])("a delayed half turn bows from the first motion at %d s", (first) => {
  const step = prepareUnitStep(0.5);
  const from = Float64Array.of(0, 0, 0, 1);
  const to = Float64Array.of(0, Math.SQRT1_2, -Math.SQRT1_2, 0);
  const begin = 0.4;
  const end = 0.8;
  const tolerance = 1e-4;
  // The first quarter of the chord may already be running below the new step.
  const over = first === begin ? [] : [
    placeStep(step, first, end - first, 1, to.map((value, c) => (value - from[c]!) / 4)),
  ];
  // A running track may itself begin with a stationary piece.
  if (first > 0 && over.length) {
    const prior = over[0]!;
    over[0] = {
      ...prior, times: Float64Array.of(0, ...prior.times),
      coefficients: Float64Array.of(0, 0, 0, 0, ...prior.coefficients),
    };
  }
  const { curve } = layTrack({
    name: "turn", kind: "attitude", start: 0, value: from, rate: new Float64Array(4), over, tolerance,
    targets: [{
      number: 0, second: end, value: to, rate: null,
      time: { begin, peak: step.peak, share: null, stop: null }, step, through: [], bows: true, beside: [],
    }],
  }, new Set(), []);
  assert.ok(curve);
  for (const at of [0, first / 2, first]) {
    assert.deepEqual(evaluateStagedCurve(curve, at), [...from]);
    assert.deepEqual(evaluateStagedCurve(curve, at, 1), [0, 0, 0, 0]);
  }
  for (const at of [begin, 0.6, end]) {
    const earlier = over.length ? readTerm(over[0]!, at, "right")[0] / 4 : 0;
    const progress = earlier + (over.length ? 0.75 : 1) * readTerm(step, (at - begin) / (end - begin), "right")[0];
    const angle = progress * Math.PI / 2;
    const expected = to.map((value, c) => Math.sin(angle) * value + Math.cos(angle) * from[c]!);
    const actual = evaluateStagedCurve(curve, at);
    assert.ok(Math.hypot(...expected.map((value, c) => value - actual[c]!)) <= tolerance, String(at));
  }
});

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

test.each([
  ["at rest", 0, 0, null, 1],
  ["with a speed", 0, 1, null, null],
  ["behind a speed that runs out", 1, 0, null, 1],
  ["with a time to stop", 0, 0, 0.5, 1],
] as const)("a target met %s has one knot, although its begin plus the time between them misses it by one step", (_, before, rate, stop, share) => {
  const start = 0.30000000000000004;
  const second = 2.35;
  assert.ok(start + (second - start) < second);
  const step = prepareUnitStep(0.5);
  const { curve } = layTrack({
    name: "slide", kind: "scalar", start, value: Float64Array.of(0), rate: Float64Array.of(before), over: [], tolerance: 1e-3,
    targets: [{
      number: 0, second, value: Float64Array.of(1), rate: rate === 0 ? null : Float64Array.of(rate),
      time: { begin: start, peak: step.peak, share, stop }, step, through: [], bows: false, beside: [],
    }],
  }, new Set(), []);
  assert.ok(curve);
  const { times } = curve;
  assert.deepEqual([...times].filter((at) => Math.abs(at - second) < 1e-9), [second], [...times].join());
  const [value, left] = readTerm(curve, second, "left");
  assert.ok(Math.abs(value - 1) <= 1e-9 && Math.abs(left - rate) <= 1e-9, `${value}, ${left}`);
});

test("the glass elbow approach meets its slow opposing rate without a jump at either bend", () => {
  const step = prepareUnitStep(0.5);
  const end = 2.36;
  const target = -32.68603466297289;
  const rate = 4.54082661293227e-8;
  const { curve } = layTrack({
    name: "roll", kind: "scalar", start: 0, value: Float64Array.of(61.06375414561824),
    rate: Float64Array.of(0), over: [], tolerance: 1,
    targets: [{
      number: 0, second: end, value: Float64Array.of(target), rate: Float64Array.of(rate),
      time: { begin: 0, peak: 0.5, share: null, stop: null }, step, through: [], bows: false, beside: [],
    }],
  }, new Set(), []);
  assert.ok(curve);
  for (const bend of [0.42434192022139505, 1.935658079778605]) {
    const knots: readonly number[] = [...curve.times].filter((t) => Math.abs(t - bend) < 1e-9);
    assert.equal(knots.length, 1);
    const [left, incoming] = readTerm(curve, knots[0]!, "left");
    const [right, outgoing] = readTerm(curve, knots[0]!, "right");
    assert.ok(Math.abs(left - right) <= 1e-10, String(bend));
    assert.ok(Math.abs(incoming - outgoing) <= 1e-10, String(bend));
  }
  const [value, speed] = readTerm(curve, end, "left");
  assert.ok(Math.abs(value - target) <= 1e-10);
  assert.ok(Math.abs(speed - rate) <= 1e-10);
});

test.each([-1, 1])("joined cubic origins preserve values and rates through a stop, direction %d", (direction) => {
  // Write t(t+1)^2 in three local clocks. The second and third pieces
  // start on opposite sides of the anchors, by more than one float.
  const starts = [0, 1 + direction * 2 ** -33, 2 - direction * 2 ** -32];
  const value = (t: number) => t * (t + 1) ** 2;
  const rate = (t: number) => (t + 1) * (3 * t + 1);
  const anchors = [0, 1, 2].map((second) => ({ second, value: Float64Array.of(value(second)) }));
  const term = {
    times: Float64Array.of(...starts, 4),
    sizes: Float64Array.of(1),
    coefficients: Float64Array.from(starts.flatMap((t) => [value(t), rate(t), 3 * t + 2, 1])),
  };
  const original = term.coefficients.slice();
  const curve = writeSum("scalar", anchors, [term], 1);
  assert.deepEqual(term.coefficients, original);
  assert.deepEqual([...term.times], [...starts, 4]);
  assert.deepEqual([...curve.times], [0, 1, 2, 2.5, 3]);
  for (const t of [0.5, 1, 1.5, 2])
    for (const side of ["left", "right"] as const) {
      const [position, speed] = readTerm(curve, t, side);
      assert.ok(Math.abs(position - value(t)) <= 1e-12, `${side} value at ${t}`);
      assert.ok(Math.abs(speed - rate(t)) <= 1e-12, `${side} rate at ${t}`);
    }
  const [rest, stopped] = readTerm(curve, 3, "left");
  assert.ok(Math.abs(rest - (value(2) + rate(2) / 2)) <= 1e-12);
  assert.ok(Math.abs(stopped) <= 1e-12);
});

test("bends that name one instant share one knot, and bends farther apart keep theirs", () => {
  const step = prepareUnitStep(0.5);
  const one = Float64Array.of(1);
  const first = step.times[1]!;
  // The next step begins so early that its first bend falls on the target of the one before.
  const lead = first / (1 - first);
  const near = (second: number) => {
    const anchors = [0, 1, 2].map((at) => ({ second: at, value: Float64Array.of(at) }));
    const next = placeStep(step, 1 - lead, 1 + lead, 1, one);
    const times = next.times.slice();
    times[1] = second;
    const curve = writeSum("scalar", anchors, [placeStep(step, 0, 1, 1, one), { ...next, times }], null);
    return { curve, knots: [...curve.times].filter((at) => Math.abs(at - 1) < 1e-3) };
  };
  const exact = near(1).curve;
  for (const missed of [1 - 2 ** -53, 1 + 2 ** -52]) {
    const { curve, knots } = near(missed);
    assert.deepEqual(knots, [1]);
    assert.deepEqual(curve, exact);
  }
  assert.deepEqual(near(1 - 1e-6).knots, [1 - 1e-6, 1]);
  assert.deepEqual(near(1 + 1e-6).knots, [1, 1 + 1e-6]);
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
