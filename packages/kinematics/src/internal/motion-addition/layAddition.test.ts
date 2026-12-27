import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type { IAutoMovieStagedCurve, IAutoMovieStagingAdditionWave } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { LaidAddition } from "./LaidAddition";
import { constantPieces } from "./constantPieces";
import { layAddition } from "./layAddition";
import { rampPieces } from "./rampPieces";
import { scalarPieces } from "./scalarPieces";

type Sine = IAutoMovieStagingAdditionWave.ISine;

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
