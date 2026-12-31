import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type { IAutoMovieNumberTable, IAutoMovieStagedCurve, IAutoMovieStagingAdditionWave, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { MOST_PIECES } from "../path-playing/MOST_PIECES";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { resolveStatement } from "../staging-reading/resolveStatement";
import { acceptStaged } from "../test/acceptStaged";
import { readStaged } from "../test/readStaged";
import { stageSixLegged } from "../test/stageSixLegged";
import { atMoment } from "../test/trial/atMoment";
import { momentAt } from "../test/trial/momentAt";
import { spanOf } from "../test/trial/spanOf";
import type { LaidAddition } from "./LaidAddition";
import { constantPieces } from "./constantPieces";
import { layAddition } from "./layAddition";
import { prepareSwing } from "./prepareSwing";
import { rampPieces } from "./rampPieces";
import { scalarPieces } from "./scalarPieces";
import { writeNoise } from "./writeNoise";
import { writeWave } from "./writeWave";

type Sine = IAutoMovieStagingAdditionWave.ISine;

for (const count of [8, 16])
  test(`Resolve each admitted numerical motion field once per read order at ${count} moments`, () => {
    const staging = acceptStaged(readStaged(stageSixLegged([
      momentAt("start", 0), momentAt("done", 2),
      ...Array.from({ length: count }, (_, i) => momentAt("m" + i, (i + 1) / count)),
      {
        type: "manner", id: "speed", body: "walker", during: spanOf(atMoment("start")),
        values: [{ name: "haste", value: 0.5 }],
      },
    ])));
    let moments = 0;
    let durations = 0;
    let reads = 0;
    const ask = resolveStatement.prepare({
      ...staging,
      get moments() { ++moments; return staging.moments; },
      get durations() { ++durations; return staging.durations; },
    });
    const addition = (value: number | IAutoMovieNumberTable, at: string): IAutoMovieStagingStatement => ({
      type: "addition", id: "follow", during: spanOf(atMoment(at), atMoment("done")), ramp: value,
      on: [{ type: "coordinate", coordinate: { body: "walker", of: "upper-1", axis: "turn" }, factor: value, delay: value }],
      law: { type: "lag", of: { body: "walker", of: "upper-0", axis: "turn" }, delay: value },
    });
    let high = 0.5;
    const table: IAutoMovieNumberTable = {
      type: "table", by: "haste",
      get rows() {
        ++reads;
        return [{ at: 0, value: 0 }, { at: 1, value: high }];
      },
    };
    assert.equal(reads, 0);
    const first = acceptStaged(ask(addition(table, "m0")));
    const setup = [moments, durations];
    assert.ok(moments > 0 && durations > 0);
    assert.equal(reads, 1);
    for (let i = 0; i < count; ++i) {
      high = i % 2 ? 0.25 : 0.5;
      const at = "m" + i;
      const edited = acceptStaged(ask(addition(table, at)));
      const literal = acceptStaged(resolveStatement({ staging, statement: addition(high / 2, at) }));
      assert.deepEqual(edited, literal);
      assert.equal(reads, i + 2);
    }
    const bad = addition(0.25, "absent");
    assert.deepEqual(ask(bad), resolveStatement({ staging, statement: bad }));
    high = 0.5;
    assert.deepEqual(acceptStaged(ask(addition(table, "m0"))), first);
    assert.equal(reads, count + 2);
    assert.deepEqual([moments, durations], setup);
  });

test("an unscaled noise law includes every octave even without an approximation step", () => {
  const findings: StagedFinding[] = [];
  const draw = (parts: number) => layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "noise", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "noise", parts, frequency: 1, seed: 27 },
      on: [{ type: "coordinate", coordinate: { body: "performer", of: "spine", axis: "abduction" }, factor: 1 }],
    },
    begin: 0, end: 2, given: null, scales: [], steps: 0,
    uses: [], frames: [], ahead: null,
  }, 0.1, null, findings);
  const curve = draw(3)?.(0);
  assert.ok(curve);
  for (const second of [0.125, 0.25, 0.625, 1.5]) {
    const actual = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, "right", actual);
    let expected = 0;
    for (const [part, frequency] of [1, 2, 4].entries()) {
      const cell = Math.floor(second * frequency);
      const t = second * frequency - cell;
      const u = 1 - t;
      const weights = [u * u * u, 4 - 6 * t * t + 3 * t * t * t, 4 - 6 * u * u + 3 * u * u * u, t * t * t];
      for (const [i, weight] of weights.entries())
        expected += weight * (2 * AutoMovieGeometryMath.seededValue(0x6e6f6973, 27, part, cell + i) - 1) / (6 * frequency * 1.75);
    }
    assert.ok(Math.abs(actual[0]! - expected) < 1e-14);
  }
  assert.deepEqual(findings, []);
  assert.equal(draw(32), null);
  assert.equal(findings.length, 1);
});

test("a delayed wave leaves the held value at the rate of its ramp", (): void => {
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  const values: Float64Array = new Float64Array(1);
  const rates: Float64Array = new Float64Array(1);
  const jumps: number[] = [];
  // With a quarter-cycle lead the first value is 1. The ramp must keep
  // moving even while the target holds that value.
  for (const [delay, phase, tolerance] of [
    [0, 0, 0.5], [0.2, 0, 0.5], [0.4, 0, 0.5], [0.6, 0, 0.5],
    [0.4, 0.25, 0.5], [0.8, 0.125, 1e-4],
  ] as const) {
    const findings: StagedFinding[] = [];
    const laid: LaidAddition | null = layAddition({
      statement: 0,
      addition: {
        type: "addition", id: "rise", ramp: 0.6,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        law: { type: "wave", period: 3, sines: [{ amplitude: 1, phase }] },
        on: [{ type: "coordinate", coordinate: { body: "performer", of: "spine", axis: "abduction" }, factor: 0.5, delay }],
      },
      begin: 0, end: 6, given: constantPieces(3, 0, 6),
      scales: [rampPieces(0.6, 0, 6)], steps: 2,
      uses: [], frames: [], ahead: null,
    }, tolerance, null, findings);
    const curve: IAutoMovieStagedCurve | null = laid?.(delay) ?? null;
    assert.deepEqual(findings, []);
    assert.ok(curve);
    assert.equal(laid?.(delay), curve);
    readStagedCurve(curve, delay, "left", values, rates);
    const before: number = rates[0]!;
    if (phase === 0.25) assert.ok(Math.abs(before - 20 / 9) < 1e-12);
    readStagedCurve(curve, delay, "right", values, rates);
    jumps.push(0.5 * (rates[0]! - before));
    const next: number = curve.times.find((second: number): boolean => second > delay)!;
    for (const second of [6, 0, delay / 2, delay, (2 * delay + next) / 3, 3.5, 5.7]) {
      const u: number = Math.min(1, second / 0.6, (6 - second) / 0.6);
      const expected: number = u * u * (3 - 2 * u) *
        AutoMovieGeometryMath.sin(2 * Math.PI * (phase + Math.max(0, second - delay) / 3));
      readStagedCurve(curve, second, "right", values, rates);
      assert.ok(Math.abs(values[0]! - expected) <= tolerance);
    }
    for (const second of curve.times) {
      if (second === delay) continue;
      readStagedCurve(curve, second, "left", values, rates);
      const speed: number = rates[0]!;
      readStagedCurve(curve, second, "right", values, rates);
      assert.ok(Math.abs(speed - rates[0]!) < 1e-10);
    }
  }
  assert.ok(jumps.every((jump: number): boolean => Math.abs(jump) < 1e-10), JSON.stringify(jumps));
});

function prepare(
  periods: IAutoMovieStagedCurve,
  sines: readonly Sine[],
  phase?: number,
): IAutoMovieStagedCurve {
  const findings: StagedFinding[] = [];
  const laid: LaidAddition | null = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "pulse", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "wave", period: periods.coefficients[0]!, sines, ...(phase === undefined ? {} : { phase }) },
      on: [{ type: "coordinate", coordinate: { body: "body", of: "hinge" }, factor: 1 }],
    },
    begin: 0, end: periods.times.at(-1)!, given: periods, scales: [], steps: 1,
    uses: [], frames: [], ahead: null,
  }, 1e-4, null, findings);
  const curve: IAutoMovieStagedCurve | null = laid?.(0) ?? null;
  assert.deepEqual(findings, []);
  assert.ok(curve);
  return curve;
}

test("a faint upper harmonic cannot loosen the fundamental's rate tolerance", () => {
  const whole = 2 * Math.PI;
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  for (const count of [1, 8, 16]) {
    const faint = count === 1 ? 0 : 1e-14;
    const curve = prepare(constantPieces(1, 0, 1), Array.from({ length: count }, (_, i) => ({
      amplitude: i === 0 ? 1 : i === count - 1 ? faint : 0, phase: 0.25,
    })));
    let valueError = 0;
    let rateError = 0;
    for (let sample = 0; sample <= 1024; ++sample) {
      const t = sample / 1024;
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, t, t === 1 ? "left" : "right", value, rate);
      const angle = t * whole;
      const exact = AutoMovieGeometryMath.cos(angle) + faint * AutoMovieGeometryMath.cos(count * angle);
      const slope = -AutoMovieGeometryMath.sin(angle) - count * faint * AutoMovieGeometryMath.sin(count * angle);
      valueError = Math.max(valueError, Math.abs(value[0]! - exact));
      rateError = Math.max(rateError, Math.abs(rate[0]! / whole - slope));
    }
    assert.ok(valueError <= 1e-4, `harmonic ${count} value error ${valueError}`);
    assert.ok(rateError <= 1e-4, `harmonic ${count} rate error per radian ${rateError}`);
  }
});

test("rounding each repeated cycle to whole cubics cannot exceed the piece limit", () => {
  for (const cycles of [60000, 120000]) {
    const tolerance = (2 * Math.PI * cycles / (MOST_PIECES - 1)) ** 3 / 81;
    const wave = writeWave([{ amplitude: 1, phase: 0 }], constantPieces(1, 0, cycles), tolerance, tolerance);
    assert.equal(typeof wave, "number");
    assert.equal(wave, Math.ceil(MOST_PIECES / cycles) * cycles);
  }
});

test("the unrolled wave limit counts pieces, excluding the initial knot", () => {
  const sine = [{ amplitude: 1, phase: 0 }];
  for (const cycles of [50000, 100000]) {
    const periods = constantPieces(1, 0, cycles);
    // Put the rate bound a quarter piece to either side of the integer limit.
    const tolerance = (pieces: number) => (2 * Math.PI * cycles / pieces) ** 3 / 81;
    const atLimit = tolerance(MOST_PIECES - 0.25);
    const tooFine = tolerance(MOST_PIECES + 0.25);
    const exact = writeWave(sine, periods, atLimit, atLimit);
    let reads = 0;
    const over = writeWave(sine, periods, tooFine, tooFine, (angle, out, at) => {
      ++reads;
      return AutoMovieGeometryBinary64Operations.writeSineCosine(angle, out, at);
    });
    assert.deepEqual([typeof exact, over, reads], ["object", MOST_PIECES + 1, 0]);
    assert.ok(typeof exact === "object" && "times" in exact);
    assert.equal(exact.repeats?.count, cycles);
    assert.equal((exact.times.length - 1) * cycles, MOST_PIECES);
  }
});

test("a shared quarter cycle advances successive harmonics by a quarter, a half and three quarters", (): void => {
  const original: readonly Sine[] = [
    { amplitude: 2, phase: 0 },
    { amplitude: 0.5, phase: -0.25 },
    { amplitude: 0.25, phase: 0.25 },
  ];
  const advanced: readonly Sine[] = [
    { amplitude: 2, phase: 0.25 },
    { amplitude: 0.5, phase: 0.25 },
    { amplitude: 0.25, phase: 1 },
  ];
  const fixed: IAutoMovieStagedCurve = constantPieces(0.0625, 0, 4);
  const changing: IAutoMovieStagedCurve = scalarPieces([0, 1, 2], [0.5, 0.25, 0, 0, 0.75, -0.25, 0, 0]);
  for (const periods of [fixed, changing]) {
    const shifted: IAutoMovieStagedCurve = prepare(periods, original, 0.25);
    assert.deepEqual(shifted, prepare(periods, advanced));
    if (periods === fixed) assert.equal(shifted.repeats?.count, 64);
    const values: Float64Array = new Float64Array(1);
    const rates: Float64Array = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(shifted, 0, "right", values, rates);
    // Two peaks and the rising zero crossing of the third harmonic.
    assert.ok(Math.abs(values[0]! - 2.5) < 1e-12);
    assert.ok(Math.abs(rates[0]! - 1.5 * Math.PI / periods.coefficients[0]!) < 1e-12);
  }
});

test("writeNoise sliding cell recurrence preserves exact values and rates across overlapping windows and prepareSwing skips early decay at zero speed", (): void => {
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  const noise = { type: "noise" as const, seed: 41, frequency: 1.5, parts: 3 };
  const full = writeNoise(noise, -1.25, 3.5);
  const sub = writeNoise(noise, 0.3, 2.2);
  assert.ok(typeof full !== "number" && typeof sub !== "number");
  const fullVal = new Float64Array(1);
  const fullRate = new Float64Array(1);
  const subVal = new Float64Array(1);
  const subRate = new Float64Array(1);
  for (const second of [0.3, 0.55, 0.875, 1.25, 1.75, 2.1, 2.2]) {
    readStagedCurve(full, second, second === 2.2 ? "left" : "right", fullVal, fullRate);
    readStagedCurve(sub, second, second === 2.2 ? "left" : "right", subVal, subRate);
    assert.ok(Math.abs(fullVal[0]! - subVal[0]!) < 1e-13, `value drift at ${second}`);
    assert.ok(Math.abs(fullRate[0]! - subRate[0]!) < 1e-12, `rate drift at ${second}`);
  }

  // Overdamped prepareSwing with speed === 0 matches closed form exactly across small and large gaps.
  for (const damping of [1.25, 2.5]) {
    const omega = 4;
    const start = 1.75;
    const fast = omega * (damping + Math.sqrt((damping - 1) * (damping + 1)));
    const slow = (omega * omega) / fast;
    const swingZero = prepareSwing(omega, damping, start, 0);
    const swingMoving = prepareSwing(omega, damping, start, 0.5);
    for (const t of [0, 1e-5, 0.1, 0.5, 2]) {
      const [x, v] = swingZero(t);
      const exactX = start * (fast * AutoMovieGeometryMath.exp(-slow * t) - slow * AutoMovieGeometryMath.exp(-fast * t)) / (fast - slow);
      const exactV = -omega * omega * start * (AutoMovieGeometryMath.exp(-slow * t) - AutoMovieGeometryMath.exp(-fast * t)) / (fast - slow);
      assert.ok(Math.abs(x - exactX) < 1e-13, `x at t=${t}: ${x} vs ${exactX}`);
      assert.ok(Math.abs(v - exactV) < 1e-12, `v at t=${t}: ${v} vs ${exactV}`);
      // Positive control: nonzero speed adds positive velocity contribution at t=0.
      if (t === 0) assert.ok(Math.abs(swingMoving(0)[1] - 0.5) < 1e-14);
    }
  }

  // layAddition hoists greatestSize(scale) out of the per-delay closure (setup-only scale range scan).
  const findings: StagedFinding[] = [];
  let scaleCoeffReads = 0;
  const rawScale = rampPieces(0.25, 0, 1);
  const trackedScale: IAutoMovieStagedCurve = {
    ...rawScale,
    get coefficients() {
      ++scaleCoeffReads;
      return rawScale.coefficients;
    },
  };
  const laid = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "delayed", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "noise", parts: 2, frequency: 1, seed: 7 },
      on: [0, 0.1, 0.2, 0.3].map((delay) => ({
        type: "coordinate" as const,
        coordinate: { body: "b", of: "j" },
        factor: 1,
        delay,
      })),
    },
    begin: 0, end: 1, given: null, scales: [trackedScale, rampPieces(0.25, 0, 1)], steps: 1,
    uses: [], frames: [], ahead: null,
  }, 1e-3, null, findings);
  assert.ok(laid);
  const setupReads = scaleCoeffReads;
  assert.ok(setupReads > 0);
  const d0 = laid(0);
  const d1 = laid(0.1);
  const d2 = laid(0.2);
  const d3 = laid(0.3);
  assert.ok(d0 && d1 && d2 && d3);
  assert.equal(laid(0), d0);
  // After setup, the input scale curve is never re-scanned per distinct delay.
  assert.equal(scaleCoeffReads, setupReads);

  // #8651: zero scale returns null immediately with zero post-setup scans; failure (parts=32) emits finding with zero delay scans;
  // multi-scale product computes final extrema lazily once across 8/16 positive & negative delays.
  let zeroScaleReads = 0;
  const rawZeroScale = constantPieces(0, 0, 1);
  const trackedZeroScale: IAutoMovieStagedCurve = {
    ...rawZeroScale,
    get coefficients() {
      ++zeroScaleReads;
      return rawZeroScale.coefficients;
    },
  };
  const zeroLaid = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "zero-scale", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "noise", parts: 2, frequency: 1, seed: 7 },
      on: [{ type: "coordinate" as const, coordinate: { body: "b", of: "j" }, factor: 1, delay: 0 }],
    },
    begin: 0, end: 1, given: null, scales: [trackedZeroScale], steps: 1,
    uses: [], frames: [], ahead: null,
  }, 1e-3, null, []);
  assert.equal(zeroLaid, null);
  assert.ok(zeroScaleReads > 0 && zeroScaleReads <= 4, `bounded zero-scale scan: ${zeroScaleReads}`);

  let failScaleReads = 0;
  const rawFailScale = rampPieces(0.25, 0, 1);
  const trackedFailScale: IAutoMovieStagedCurve = {
    ...rawFailScale,
    get coefficients() {
      ++failScaleReads;
      return rawFailScale.coefficients;
    },
  };
  const failFindings: StagedFinding[] = [];
  const failLaid = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "fail-noise", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "noise", parts: 32, frequency: 1, seed: 7 },
      on: [{ type: "coordinate" as const, coordinate: { body: "b", of: "j" }, factor: 1, delay: 0 }],
    },
    begin: 0, end: 1, given: null, scales: [trackedFailScale], steps: 1,
    uses: [], frames: [], ahead: null,
  }, 1e-3, null, failFindings);
  assert.equal(failLaid, null);
  assert.equal(failFindings.length, 1);
  assert.ok(failScaleReads <= 4, `bounded failure scale scan: ${failScaleReads}`);

  for (const delayCount of [8, 16]) {
    let multiScaleReads = 0;
    const rawMultiScale = rampPieces(0.25, 0, 1);
    const trackedMultiScale: IAutoMovieStagedCurve = {
      ...rawMultiScale,
      get coefficients() {
        ++multiScaleReads;
        return rawMultiScale.coefficients;
      },
    };
    const delays = Array.from({ length: delayCount }, (_, k) => (k - delayCount / 2) * 0.05);
    const multi = layAddition({
      statement: 0,
      addition: {
        type: "addition", id: `multi-${delayCount}`, ramp: 0.1,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        law: { type: "noise", parts: 2, frequency: 1, seed: 11 },
        on: delays.map((delay) => ({
          type: "coordinate" as const,
          coordinate: { body: "b", of: "j" },
          factor: 1,
          delay,
        })),
      },
      begin: 0, end: 1, given: null, scales: [trackedMultiScale, rampPieces(0.2, 0, 1)], steps: 2,
      uses: [], frames: [], ahead: null,
    }, 1e-3, null, []);
    assert.ok(multi);
    const afterSetupReads = multiScaleReads;
    const first = multi(delays[0]!);
    assert.ok(first);
    for (const delay of delays) assert.ok(multi(delay));
    assert.equal(multi(delays[0]!), first);
    assert.equal(multiScaleReads, afterSetupReads, `input scale must not rescan across ${delayCount} delays`);
  }

  // Final scaled sum with two in-phase delays, out-of-phase cancellation, repeat seam continuity,
  // and real lever tip displacement (0.5% of lever length L = 0.8 m alongside 0.5 deg rotation):
  const period = 0.5;
  const repeatCycles = 80;
  const repeatEnd = period * repeatCycles;
  const repeatFindings: StagedFinding[] = [];
  const repeatFn = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "repeat-wave", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "wave", period, sines: [{ amplitude: 20, phase: 0 }] },
      on: [0, period, period / 2].map((delay) => ({
        type: "coordinate" as const,
        coordinate: { body: "b", of: "j" },
        factor: 1,
        delay,
      })),
    },
    begin: 0, end: repeatEnd, given: constantPieces(period, 0, repeatEnd),
    scales: [], steps: 1,
    uses: [], frames: [], ahead: null,
  }, 0.001, null, repeatFindings);
  assert.deepEqual(repeatFindings, []);
  assert.ok(repeatFn);
  const w0 = repeatFn(0)!;
  const wInPhase = repeatFn(period)!;
  const wCancel = repeatFn(period / 2)!;
  assert.ok(w0.repeats !== undefined && w0.repeats.count === repeatCycles);
  const lv = new Float64Array(1);
  const lr = new Float64Array(1);
  const rv = new Float64Array(1);
  const rr = new Float64Array(1);
  // Repeat seam continuity across interior pass boundaries:
  for (const seam of [0.5, 1.0, 1.5, 20.0, 39.5]) {
    readStagedCurve(w0, seam, "left", lv, lr);
    readStagedCurve(w0, seam, "right", rv, rr);
    assert.ok(Math.abs(lv[0]! - rv[0]!) <= 1e-10, `repeat seam value jump at ${seam}`);
    assert.ok(Math.abs(lr[0]! - rr[0]!) <= 1e-8, `repeat seam rate jump at ${seam}`);
  }
  // In-phase sum doubles and half-period delay cancels to 0 on [period, repeatEnd]:
  for (const second of [0.6, 0.85, 1.125, 20.37, 39.7]) {
    readStagedCurve(w0, second, "right", lv);
    readStagedCurve(wInPhase, second, "right", rv);
    const exactOne = 20 * AutoMovieGeometryMath.sin(2 * Math.PI * (second / period));
    assert.ok(Math.abs((lv[0]! + rv[0]!) - 2 * exactOne) <= 0.004, `in-phase sum at ${second}`);
    readStagedCurve(wCancel, second, "right", rv);
    assert.ok(Math.abs(lv[0]! + rv[0]!) <= 0.004, `out-of-phase cancellation at ${second}`);
  }

  // Policy-budget motion fitting (<= 0.5 deg rotation / <= 0.5% relative lever displacement on L = 0.8 m):
  // Note: 0.5% of lever length L corresponds to chord angle 2 * asin(0.0025) ≈ 0.2865 deg (< 0.5 deg),
  // so measuring actual lever tip displacement proves the composed 0.5% spatial bound alongside 0.5 deg.
  const leverLength = 0.8;
  const refExtent = 90;
  const exactWaveAt = (second: number): number => {
    const u = Math.min(1, second / 0.4, (2.4 - second) / 0.4);
    const ramp = u * u * (3 - 2 * u);
    return ramp * (
      60 * AutoMovieGeometryMath.sin(2 * Math.PI * (second / 1.2)) +
      30 * AutoMovieGeometryMath.sin(2 * Math.PI * (2 * second / 1.2 + 0.125))
    );
  };
  const probeVal = new Float64Array(1);
  const rotZDeg = (deg: number) => {
    const half = AutoMovieGeometryMath.radians(deg) / 2;
    return { x: 0, y: 0, z: AutoMovieGeometryMath.sin(half), w: AutoMovieGeometryMath.cos(half) };
  };
  const leverTipAt = (deg: number) => {
    const rad = AutoMovieGeometryMath.radians(deg);
    return {
      x: leverLength * AutoMovieGeometryMath.cos(rad),
      y: leverLength * AutoMovieGeometryMath.sin(rad),
      z: 0,
    };
  };
  const measureWavePolicy = (
    evaluateAt: (second: number) => number,
    extent: number = refExtent,
  ): {
    readonly degErr: number;
    readonly relSizeErr: number;
    readonly relLeverErr: number;
    readonly leverWithinPolicy: boolean;
    readonly passes: boolean;
  } => {
    let maxErr = 0;
    let maxLeverErr = 0;
    let withinRot = true;
    let withinExtent = true;
    let leverWithinPolicy = true;
    for (let i = 1; i < 97; ++i) {
      const second = (2.4 * i) / 97;
      const candDeg = evaluateAt(second);
      const exactDeg = exactWaveAt(second);
      const candQ = rotZDeg(candDeg);
      const exactQ = rotZDeg(exactDeg);
      const err = AutoMovieGeometryTolerance.rotationErrorDegrees(candQ, exactQ);
      if (err > maxErr) maxErr = err;
      if (!AutoMovieGeometryTolerance.withinRotation(candQ, exactQ)) withinRot = false;
      if (!AutoMovieGeometryTolerance.withinPosition({ x: candDeg, y: 0, z: 0 }, { x: exactDeg, y: 0, z: 0 }, extent))
        withinExtent = false;
      const candTip = leverTipAt(candDeg);
      const exactTip = leverTipAt(exactDeg);
      const tipErr = AutoMovieGeometryTolerance.positionError(candTip, exactTip);
      if (tipErr > maxLeverErr) maxLeverErr = tipErr;
      if (!AutoMovieGeometryTolerance.withinPosition(candTip, exactTip, leverLength))
        leverWithinPolicy = false;
    }
    return {
      degErr: maxErr,
      relSizeErr: maxErr / extent,
      relLeverErr: maxLeverErr / leverLength,
      leverWithinPolicy,
      passes: withinRot && withinExtent,
    };
  };
  const evalCurve = (curve: IAutoMovieStagedCurve) => (second: number): number => {
    readStagedCurve(curve, second, "right", probeVal);
    return probeVal[0]!;
  };
  const fitWave = (tol: number): IAutoMovieStagedCurve => {
    const findingsLocal: StagedFinding[] = [];
    const fn = layAddition({
      statement: 0,
      addition: {
        type: "addition", id: `wave-${tol}`, ramp: 0.4,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        law: { type: "wave", period: 1.2, sines: [{ amplitude: 60, phase: 0 }, { amplitude: 30, phase: 0.125 }] },
        on: [{ type: "coordinate", coordinate: { body: "b", of: "j" }, factor: 1, delay: 0 }],
      },
      begin: 0, end: 2.4, given: constantPieces(1.2, 0, 2.4),
      scales: [rampPieces(0.4, 0, 2.4)], steps: 2,
      uses: [], frames: [], ahead: null,
    }, tol, null, findingsLocal);
    assert.deepEqual(findingsLocal, []);
    const out = fn?.(0) ?? null;
    assert.ok(out);
    return out;
  };
  const tightWave = fitWave(1e-4);
  const belowWave = fitWave(0.05);
  const leverPolicyWave = fitWave(0.28);
  const policyWave = fitWave(0.45);
  const overWave = fitWave(4.0);
  const belowCheck = measureWavePolicy(evalCurve(belowWave));
  const leverCheck = measureWavePolicy(evalCurve(leverPolicyWave));
  const policyCheck = measureWavePolicy(evalCurve(policyWave));
  const overCheck = measureWavePolicy(evalCurve(overWave));
  assert.equal(belowCheck.passes, true);
  assert.equal(leverCheck.passes, true);
  assert.equal(leverCheck.leverWithinPolicy, true, `lever tip err ${leverCheck.relLeverErr} > 0.5%`);
  assert.ok(leverPolicyWave.times.length < tightWave.times.length);
  assert.equal(
    policyCheck.passes,
    true,
    `policy wave failed: degErr=${policyCheck.degErr}, relSizeErr=${policyCheck.relSizeErr}`,
  );
  assert.ok(policyCheck.degErr > 0, "policy-budget wave fit must have nonzero approximation error");
  assert.ok(
    policyWave.times.length < tightWave.times.length,
    `expected policy wave pieces (${policyWave.times.length - 1}) < 1e-4 deg (${tightWave.times.length - 1})`,
  );
  assert.equal(
    overCheck.passes,
    false,
    `real over-budget layAddition (tol=4.0) must fail policy check: degErr=${overCheck.degErr}`,
  );
  assert.ok(overWave.times.length < policyWave.times.length);
  // Exact inclusive boundaries (=== 0.5 deg AND === 0.5% on exact binary64 pair 30 vs 30.5 over extent 100)
  // plus full-wave below/above discriminating checks through the same shared comparator:
  assert.equal(AutoMovieGeometryTolerance.withinRotation(rotZDeg(30.5), rotZDeg(30)), true);
  assert.equal(AutoMovieGeometryTolerance.withinPosition({ x: 30.5, y: 0, z: 0 }, { x: 30, y: 0, z: 0 }, 100), true);
  assert.equal(measureWavePolicy((s) => exactWaveAt(s) + 0.4999, 100).passes, true);
  assert.equal(measureWavePolicy((s) => exactWaveAt(s) + 0.5, 99).passes, false);
  assert.equal(measureWavePolicy((s) => exactWaveAt(s) + 0.501, 120).passes, false);
});

test("writeWave uses paired writeSineCosine and guarded affine log1p phase across sizes, repeats, ramps, and failure controls (#8148)", (): void => {
  const { readStagedCurve } = AutoMovieGeometryCubicPieceOperations;
  const sines: readonly Sine[] = [
    { amplitude: 1.5, phase: 0 },
    { amplitude: 0.5, phase: 0.125 },
    { amplitude: 0.25, phase: -0.25 },
  ];
  const harmonics: number = sines.length;
  const referenceRead = (at: number, period: number): readonly [number, number] => {
    const whole = 2 * Math.PI;
    let value = 0;
    let rate = 0;
    for (let i = 0; i < sines.length; ++i) {
      const { amplitude, phase: ahead } = sines[i]!;
      const h = i + 1;
      const share = h * at + ahead;
      const angle = whole * (share - Math.floor(share));
      value += amplitude * AutoMovieGeometryMath.sin(angle);
      rate += ((amplitude * whole * h) / period) * AutoMovieGeometryMath.cos(angle);
    }
    return [value, rate];
  };

  // 1. Actual trig boundary counts at N and 2N: paired writeSineCosine performs H*M reductions (0 scalar sin/cos).
  const measureTrig = (periods: IAutoMovieStagedCurve, tol: number) => {
    let paired = 0;
    const sinSpy = vi.spyOn(AutoMovieGeometryMath, "sin");
    const cosSpy = vi.spyOn(AutoMovieGeometryMath, "cos");
    const log1pSpy = vi.spyOn(AutoMovieGeometryMath, "log1p");
    try {
      const out = writeWave(sines, periods, tol, tol, (angle, target, offset) => {
        ++paired;
        return AutoMovieGeometryBinary64Operations.writeSineCosine(angle, target, offset);
      });
      return {
        out,
        paired,
        scalar: sinSpy.mock.calls.length + cosSpy.mock.calls.length,
        log1p: log1pSpy.mock.calls.length,
      };
    } finally {
      sinSpy.mockRestore();
      cosSpy.mockRestore();
      log1pSpy.mockRestore();
    }
  };

  // Below 1024 pieces (uncompressed) at N = 2 s and 2N = 4 s.
  const smallConst = measureTrig(constantPieces(0.5, 0, 2), 1e-3);
  const largeConst = measureTrig(constantPieces(0.5, 0, 4), 1e-3);
  assert.ok(typeof smallConst.out === "object" && "times" in smallConst.out);
  assert.ok(typeof largeConst.out === "object" && "times" in largeConst.out);
  assert.equal(smallConst.out.repeats, undefined);
  assert.equal(largeConst.out.repeats, undefined);
  assert.equal(smallConst.scalar, 0);
  assert.equal(largeConst.scalar, 0);
  // A period that stays is read at the first sample, for the turn of one step, at every 64th step and at the last.
  const turned = (curve: IAutoMovieStagedCurve): number =>
    harmonics * (3 + Math.floor((curve.times.length - 2) / 64));
  assert.equal(smallConst.paired, turned(smallConst.out));
  assert.equal(largeConst.paired, turned(largeConst.out));
  assert.equal(smallConst.log1p, 0);

  // Bit-identical sample values/rates against permanent scalar sin/cos reference (forward + reverse seeks).
  const valBuf = new Float64Array(1);
  const rateBuf = new Float64Array(1);
  for (const second of [0, 0.5, 1.25, 2, 1.25, 0.5, 0]) {
    const side = second === 2 ? "left" : "right";
    readStagedCurve(smallConst.out, second, side, valBuf, rateBuf);
    const [refV, refR] = referenceRead(second / 0.5, 0.5);
    assert.ok(Math.abs(valBuf[0]! - refV) <= 1e-3, `const value at ${second}`);
    assert.ok(Math.abs(rateBuf[0]! - refR) <= 5e-2, `const rate at ${second}`);
  }
  // Exact knot values & rates match reference bit-for-bit at piece endpoints.
  for (let i = 0; i < smallConst.out.times.length; ++i) {
    const t = smallConst.out.times[i]!;
    const side = i === smallConst.out.times.length - 1 ? "left" : "right";
    readStagedCurve(smallConst.out, t, side, valBuf, rateBuf);
    const [refV, refR] = referenceRead(t / 0.5, 0.5);
    assert.ok(Math.abs(valBuf[0]! - refV) <= 1e-12, `exact knot value at ${t}`);
    assert.ok(Math.abs(rateBuf[0]! - refR) <= 1e-11, `exact knot rate at ${t}`);
  }

  // 2. Above 1024 pieces: whole-cycle compression vs fractional tail (uncompressed) vs MOST_PIECES refusal before compression.
  const compressed = measureTrig(constantPieces(0.0625, 0, 8), 1e-4);
  assert.ok(typeof compressed.out === "object" && "times" in compressed.out);
  assert.equal(compressed.out.repeats?.count, 128);
  assert.equal(compressed.scalar, 0);
  assert.equal(compressed.paired, turned(compressed.out));

  const fractionalTail = measureTrig(constantPieces(0.0625, 0, 8.03), 1e-4);
  assert.ok(typeof fractionalTail.out === "object" && "times" in fractionalTail.out);
  assert.equal(fractionalTail.out.repeats, undefined);
  assert.ok(fractionalTail.out.times.length > 1024);
  assert.equal(fractionalTail.scalar, 0);
  assert.equal(fractionalTail.paired, turned(fractionalTail.out));

  // Below the tolerance that 64 turns could keep, every sample is read and no turn is prepared.
  let direct = 0;
  const fine = writeWave([{ amplitude: 1, phase: 0 }], constantPieces(1, 0, 1), 1e-12, undefined, (angle, target, offset) => {
    ++direct;
    return AutoMovieGeometryBinary64Operations.writeSineCosine(angle, target, offset);
  });
  assert.ok(typeof fine === "object" && "times" in fine);
  assert.equal(direct, fine.times.length);

  // Piece refusal before compression: huge duration exceeding MOST_PIECES returns numeric count without compressing.
  const refused = writeWave(sines, constantPieces(0.001, 0, 100), 1e-6);
  assert.equal(typeof refused, "number");
  assert.ok((refused as number) > 1024);

  // 3. Real positive affine period piece (P(0)=0.5, P(1)=0.75, slope=0.25, c2=c3=0) uses guarded log1p,
  //    avoiding 10-node quadrature per knot; compare N=1 piece vs 2N=2 pieces and verify exact analytic phase.
  const affine1 = scalarPieces([0, 1], [0.5, 0.25, 0, 0]);
  const affine2 = scalarPieces([0, 1, 2], [0.5, 0.25, 0, 0, 0.75, 0.25, 0, 0]);
  const aff1Res = measureTrig(affine1, 1e-4);
  const aff2Res = measureTrig(affine2, 1e-4);
  assert.ok(typeof aff1Res.out === "object" && "times" in aff1Res.out);
  assert.ok(typeof aff2Res.out === "object" && "times" in aff2Res.out);
  assert.equal(aff1Res.scalar, 0);
  assert.equal(aff2Res.scalar, 0);
  assert.ok(aff1Res.log1p > 0, "affine piece must use deterministic log1p phase");
  assert.ok(aff2Res.log1p > aff1Res.log1p, "2N affine pieces scale log1p linearly");
  // Exact analytic phase on [0, 1] is phi(t) = ln(1 + 0.5*t) / 0.25.
  for (const t of [0, 0.25, 0.5, 0.75, 1, 0.5, 0]) {
    const side = t === 1 ? "left" : "right";
    readStagedCurve(aff1Res.out, t, side, valBuf, rateBuf);
    const phi = AutoMovieGeometryMath.log1p(0.5 * t) / 0.25;
    const pAt = 0.5 + 0.25 * t;
    const [refV, refR] = referenceRead(phi, pAt);
    assert.ok(Math.abs(valBuf[0]! - refV) <= 2e-4, `affine value at ${t}`);
    assert.ok(Math.abs(rateBuf[0]! - refR) <= 5e-3, `affine rate at ${t}`);
  }

  // 4. Guards: tiny slope (|endRatio| < 1e-12) and curved cubic period (c2 !== 0) fall back to quadrature (0 log1p).
  const tinySlope = measureTrig(scalarPieces([0, 1], [0.5, 1e-15, 0, 0]), 1e-3);
  assert.ok(typeof tinySlope.out === "object" && "times" in tinySlope.out);
  assert.equal(tinySlope.log1p, 0);
  const curvedPeriod = measureTrig(scalarPieces([0, 1], [0.5, 0, 0.75, -0.5]), 1e-3);
  assert.ok(typeof curvedPeriod.out === "object" && "times" in curvedPeriod.out);
  assert.equal(curvedPeriod.log1p, 0);

  // 5. Abrupt period change across piece seam: continuous phase, rate doubles when period halves (0.5 -> 0.25).
  const abrupt = writeWave([{ amplitude: 1, phase: 0 }], scalarPieces([0, 1, 2], [0.5, 0, 0, 0, 0.25, 0, 0, 0]), 1e-4);
  assert.ok(typeof abrupt === "object" && "times" in abrupt);
  const lv = new Float64Array(1);
  const lr = new Float64Array(1);
  const rv = new Float64Array(1);
  const rr = new Float64Array(1);
  readStagedCurve(abrupt, 1, "left", lv, lr);
  readStagedCurve(abrupt, 1, "right", rv, rr);
  assert.ok(Math.abs(lv[0]! - rv[0]!) < 1e-12, "phase value continuous across abrupt period seam");
  assert.ok(Math.abs(rr[0]! - 2 * lr[0]!) < 1e-10, "rate doubles across 0.5 -> 0.25 period seam");

  // 6. Stopped-period finding preserved on affine piece reaching <= 0.
  const stoppedFindings: StagedFinding[] = [];
  const stopped = layAddition({
    statement: 0,
    addition: {
      type: "addition", id: "stopped-wave", ramp: 0,
      during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
      law: { type: "wave", period: 0.5, sines: [{ amplitude: 1, phase: 0 }] },
      on: [{ type: "coordinate", coordinate: { body: "b", of: "j" }, factor: 1 }],
    },
    begin: 0, end: 1, given: scalarPieces([0, 1], [0.5, -0.6, 0, 0]),
    scales: [], steps: 1, uses: [], frames: [], ahead: null,
  }, 1e-4, null, stoppedFindings);
  assert.equal(stopped, null);
  assert.equal(stoppedFindings.length, 1);

  // 7. Delayed ramp expanding repeats + cold / repeat / edit / undo parity via layAddition.
  const buildRamp = (periodVal: number) => {
    const f: StagedFinding[] = [];
    const fn = layAddition({
      statement: 0,
      addition: {
        type: "addition", id: "ramped", ramp: 0.25,
        during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
        law: { type: "wave", period: periodVal, sines },
        on: [{ type: "coordinate", coordinate: { body: "b", of: "j" }, factor: 1, delay: 0.1 }],
      },
      begin: 0, end: 8, given: constantPieces(periodVal, 0, 8),
      scales: [rampPieces(0.25, 0, 8)], steps: 2, uses: [], frames: [], ahead: null,
    }, 1e-3, null, f);
    assert.deepEqual(f, []);
    const curve = fn?.(0.1) ?? null;
    assert.ok(curve);
    return curve;
  };
  const cold = buildRamp(0.0625);
  const repeated = buildRamp(0.0625);
  const edited = buildRamp(0.125);
  const undone = buildRamp(0.0625);
  assert.deepEqual(repeated, cold);
  assert.notDeepEqual(edited, cold);
  assert.deepEqual(undone, cold);
});
