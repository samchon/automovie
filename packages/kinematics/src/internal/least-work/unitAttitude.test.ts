import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseState } from "../pose-joining/IPoseState";
import { subtractAttitude } from "../pose-joining/subtractAttitude";
import { checkAttitude } from "../staged-motion/checkAttitude";
import { checkCurve } from "../staged-motion/checkCurve";
import { foldMotion } from "./foldMotion";
import { unitAttitude } from "./unitAttitude";

describe("unitAttitude and subtractAttitude unit-sphere soundness", (): void => {
  test.each([8, 16])("an invalid held quaternion belongs to the last of %i passes", (count) => {
    const source: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times: Float64Array.of(2, 2.5),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      repeats: { count, rise: new Float64Array(4) }, terminal: new Float64Array(4),
    };
    const faults: number[][] = [];
    const fixed = unitAttitude(source, 0.1, (a, b) => faults.push([a, b]));
    assert.deepEqual(faults, [[2 + count / 2, 2 + count / 2]]);
    assert.deepEqual(fixed.terminal, Float64Array.of(0, 0, 0, 1));
    for (const value of [Number.MIN_VALUE, Number.MAX_VALUE]) {
      const scaled = unitAttitude({ ...source, terminal: Float64Array.of(value, 0, 0, value) });
      assert.equal(scaled.terminal![0], 1 / Math.sqrt(2));
      assert.equal(scaled.terminal![3], 1 / Math.sqrt(2));
    }
  });

  test.each([1, 2])("the right end is projected independently of pieces of length %i", (scale) => {
    const source: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, scale, 0, 0, 0),
      terminal: Float64Array.of(0.2, 0, 0, 1),
    };
    const fixed = unitAttitude(source);
    const held = fixed.terminal!;
    assert.ok(Math.abs(AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.hypot(held[0]!, held[1]!), AutoMovieGeometryMath.hypot(held[2]!, held[3]!)) - 1) < 1e-15);
    assert.ok(Math.abs(held[0]! / held[3]! - 0.2) < 1e-15);
    assert.deepEqual(source.terminal, Float64Array.of(0.2, 0, 0, 1));
    assert.equal(unitAttitude(fixed), fixed);
    if (scale === 1) assert.equal(fixed.coefficients, source.coefficients);
  });

  test("a refit that flips the last piece also flips its held side", () => {
    const row = (w: number) => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, w, 0, 0, 0];
    const source: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times: Float64Array.of(0, 1, 2),
      coefficients: Float64Array.of(...row(2), ...row(-2)), terminal: Float64Array.of(0.6, 0, 0, -0.8),
    };
    const fixed = unitAttitude(source);
    assert.equal(fixed.coefficients[28], 1);
    assert.equal(fixed.terminal![0], -0.6);
    assert.equal(fixed.terminal![3], 0.8);
    assert.deepEqual(source.terminal, Float64Array.of(0.6, 0, 0, -0.8));
  });

  test.each([4, 8])("retains the direction of %i damaged cubics and their terminal step", (count) => {
    const row = [0, 0.8, -0.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, -2.4, 2.4, 0];
    const raw = Float64Array.from(Array.from({ length: count }, () => row).flat());
    let reads = 0;
    const source: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4,
      times: Float64Array.from({ length: count + 1 }, (_, i) => i),
      coefficients: new Proxy(raw, {
        get(target, key) {
          if (typeof key === "string" && /^[0-9]+$/u.test(key)) ++reads;
          const value = Reflect.get(target, key, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
      }),
      repeats: { count: 2, rise: new Float64Array(4) },
      terminal: Float64Array.of(0, 1, 0, 0),
    };
    const fixed = unitAttitude(source);
    const pieces = fixed.times.length - 1;
    assert.ok(pieces <= 32 * count && reads <= 640 * count, JSON.stringify({ pieces, reads }));
    const q = new Float64Array(4);
    for (let i = 0; i < 2 * count; ++i)
      for (const u of [0.5, 0.03125, 0.3125, 0.8125, 0.96875]) {
        AutoMovieGeometryCubicPieceOperations.readStagedCurve(fixed, i + u, "right", q);
        const at = u * (1 - u);
        const degrees = 360 / Math.PI * Math.abs(AutoMovieGeometryMath.atan2(q[0]!, q[3]!) - AutoMovieGeometryMath.atan2(0.8 * at, 1 - 2.4 * at));
        assert.ok(degrees <= 0.1, JSON.stringify({ i, u, degrees }));
      }
    assert.equal(fixed.repeats, source.repeats);
    assert.deepEqual(fixed.terminal, source.terminal);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(fixed, 2 * count, "left", q);
    assert.ok(Math.abs(q[0]!) < 1e-12 && Math.abs(q[3]! - 1) < 1e-12);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(fixed, 2 * count, "right", q);
    assert.deepEqual(q, source.terminal);
  });

  test("a projected attitude keeps the right end independently of its left limit", () => {
    const source: IAutoMovieStagedCurve = {
      kind: "attitude", width: 4, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0),
      terminal: Float64Array.of(0, 0, 1, 0),
    };
    assert.deepEqual(unitAttitude(source).terminal, source.terminal);
  });

  test.each([false, true])("folding enforces the angular tolerance with last=%s", (last) => {
    const piece = (coefficients: Float64Array): IAutoMovieResolvedPieces => ({
      body: 0, holder: -1, place: null, interval: { start: 0, end: 1 },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients },
      coordinates: [], still: new Float64Array(),
    });
    const result = foldMotion({
      pieces: [piece(Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0))],
      corrections: [piece(Float64Array.of(0, 0.8, -0.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -2.4, 2.4, 0))],
      tolerance: { distance: 1e-3, angle: 0.001, time: 1e-3 }, demand: null, last,
    });
    assert.ok(result.success);
    assert.deepEqual(result.warnings ?? [], []);
    const q = new Float64Array(4);
    for (let i = 0; i <= 100; ++i) {
      const u = i / 100;
      const at = u * (1 - u);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(result.value[0]!.attitude!, u, "right", q);
      const degrees = 360 / Math.PI * Math.abs(AutoMovieGeometryMath.atan2(q[0]!, q[3]!) - AutoMovieGeometryMath.atan2(0.8 * at, 1 - 2.4 * at));
      assert.ok(degrees <= 0.001, JSON.stringify({ u, degrees }));
    }
  });

  test("returns already-valid attitude curves by identical reference", (): void => {
    const coefficients: Float64Array = new Float64Array(16);
    // Constant unit quaternion [0, 0, 0, 1].
    coefficients[12] = 1;
    const valid: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1),
      coefficients,
    };
    assert.equal(unitAttitude(valid), valid);
  });

  test("re-projects blown-up and off-unit attitude curves back onto S^3 so checkCurve passes", (): void => {
    const coefficients: Float64Array = new Float64Array(16);
    // Piece from huge non-unit quaternion (norm ~139195) to another off-unit quaternion with large rates.
    const startQ: readonly number[] = [0, 0, 139195.297, 0];
    const startRate: readonly number[] = [50000, 0, 0, 100000];
    const endQ: readonly number[] = [0, 0.994, 0, 0.05];
    const endRate: readonly number[] = [0, -10, 20, 5];
    for (let c: number = 0; c < 4; ++c) {
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * c,
        1,
        startQ[c]!,
        startRate[c]!,
        endQ[c]!,
        endRate[c]!,
      );
    }
    const damaged: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1),
      coefficients,
    };
    const repaired: IAutoMovieStagedCurve = unitAttitude(damaged);
    const faults: string[] = [];
    checkCurve(repaired, ["curves", 0], (_segments, value, expected) => {
      faults.push(`${String(value)} != ${expected}`);
    });
    assert.deepEqual(faults, []);
  });

  test("subtractAttitude does not divide by near-zero base quaternion length", (): void => {
    const state: IPoseState = {
      values: Float64Array.of(0, 0, 0, 0, 0, 0, 1),
      rates: Float64Array.of(0, 0, 0, 0.1, 0, 0, 0),
    };
    const below: IPoseState = {
      values: Float64Array.of(0, 0, 0, 1e-9, 0, 0, 0),
      rates: Float64Array.of(0, 0, 0, 1, 0, 0, 0),
    };
    subtractAttitude(state, below);
    for (let c: number = 3; c < 7; ++c)
      assert.ok(Math.abs(state.rates[c]!) < 10);
    // Base + delta restores unit length.
    let norm2: number = 0;
    for (let c: number = 3; c < 7; ++c) {
      const sum: number = below.values[c]! + state.values[c]!;
      norm2 += sum * sum;
    }
    assert.ok(Math.abs(Math.sqrt(norm2) - 1) < 1e-12);
  });

  test("catches and repairs interior quarter-point zero q(0.25)=0 that passes endpoint and midpoint checks", (): void => {
    // q0(t) = 3t^2 - 2t^3 - (10/9)t(1-t)^2 = -(10/9)t + (47/9)t^2 - (28/9)t^3
    // q3(t) = 1 - 3t^2 + 2t^3 + 18t^2(t-1) = 1 - 21t^2 + 20t^3
    // Unit endpoints q(0)=(0,0,0,1), q(1)=(1,0,0,0), ||q(0.5)|| > 1.7 > 0.5, yet q(0.25) = (0,0,0,0)!
    const coefficients: Float64Array = Float64Array.of(
      0, -10 / 9, 47 / 9, -28 / 9,
      0, 0, 0, 0,
      0, 0, 0, 0,
      1, 0, -21, 20,
    );
    const bad: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1),
      coefficients,
    };

    const rawFaults: string[] = [];
    checkCurve(bad, ["curves", 0], (_segments, value, expected) => {
      rawFaults.push(`${String(value)} != ${expected}`);
    });
    assert.ok(rawFaults.length > 0, "checkCurve must reject interior quarter-point zero quaternion");

    const repaired: IAutoMovieStagedCurve = unitAttitude(bad);
    assert.notEqual(repaired, bad);
    assert.ok(repaired.times.length - 1 <= 256, "at most 256 children per damaged input piece");
    for (let i: number = 1; i < repaired.times.length; ++i)
      assert.ok(repaired.times[i]! > repaired.times[i - 1]!);
    const repairedFaults: string[] = [];
    checkCurve(repaired, ["curves", 0], (_segments, value, expected) => {
      repairedFaults.push(`${String(value)} != ${expected}`);
    });
    assert.deepEqual(repairedFaults, []);
    // Idempotent on repaired valid output.
    assert.equal(unitAttitude(repaired), repaired);

    // Opposite-sign endpoints with nonzero tangent rates and all-zero piece repair cleanly.
    const oppCoeffs: Float64Array = new Float64Array(32);
    const sQ = [0, 0, 0, 1];
    const sD = [0.2, 0, 0, 0];
    const eQ = [0, 0, 0, -1];
    const eD = [-0.2, 0, 0, 0];
    for (let c: number = 0; c < 4; ++c)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(oppCoeffs, 4 * c, 1, sQ[c]!, sD[c]!, eQ[c]!, eD[c]!);
    // Piece 2 is identically zero quaternion.
    const twoBad: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1, 2),
      coefficients: oppCoeffs,
    };
    const fixedTwo: IAutoMovieStagedCurve = unitAttitude(twoBad);
    const twoFaults: string[] = [];
    checkCurve(fixedTwo, ["curves", 0], (_segments, value, expected) => {
      twoFaults.push(`${String(value)} != ${expected}`);
    });
    assert.deepEqual(twoFaults, []);

    // Constant zero-sum fallback in foldMotion produces unit identity quaternion.
    const basePiece: IAutoMovieResolvedPieces = {
      body: 0,
      interval: { start: 0, end: 1 },
      holder: -1,
      place: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: new Float64Array(12) },
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
      coordinates: [],
      still: new Float64Array(0),
    };
    const cancelCorr: IAutoMovieResolvedPieces = {
      ...basePiece,
      place: null,
      attitude: { kind: "attitude", width: 4, times: Float64Array.of(0, 1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, -1, 0, 0, 0) },
    };
    const folded = foldMotion({
      pieces: [basePiece],
      corrections: [cancelCorr],
      demand: null,
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
    });
    assert.equal(folded.success, true);
    const att = folded.value[0]!.attitude!;
    assert.deepEqual(folded.warnings?.map(({ kind }) => kind), ["undecided"]);
    const out: Float64Array = new Float64Array(4);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(att, 0.5, "right", out);
    const norm: number = Math.sqrt(
      out[0]! * out[0]! + out[1]! * out[1]! + out[2]! * out[2]! + out[3]! * out[3]!,
    );
    assert.ok(Math.abs(norm - 1) <= 1e-12);
  });

  test("foldMotion leaves untouched non-unit base attitude curves unaltered when no attitude correction applies", (): void => {
    // Synthetic base attitude `(0, t/4, 0, 1)` on `[0, 2]` (exact curved-way rolling test shape).
    const baseAttitude: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 2),
      coefficients: Float64Array.of(
        0, 0, 0, 0,
        0, 0.25, 0, 0,
        0, 0, 0, 0,
        1, 0, 0, 0,
      ),
    };
    const basePiece: IAutoMovieResolvedPieces = {
      body: 0,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: { kind: "place", width: 3, times: Float64Array.of(0, 2), coefficients: new Float64Array(12) },
      attitude: baseAttitude,
      coordinates: [],
      still: new Float64Array(0),
    };
    // Correction only alters `place` (leaves `attitude: null`).
    const placeOnlyCorrection: IAutoMovieResolvedPieces = {
      ...basePiece,
      place: {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(0.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0),
      },
      attitude: null,
    };
    const folded = foldMotion({
      pieces: [basePiece],
      corrections: [placeOnlyCorrection],
      demand: null,
      tolerance: { distance: 1e-3, angle: 0.1, time: 1e-3 },
    });
    assert.equal(folded.success, true);
    assert.deepEqual([...folded.value[0]!.attitude!.coefficients], [...baseAttitude.coefficients]);
    assert.deepEqual([...folded.value[0]!.attitude!.times], [...baseAttitude.times]);
  });

  test("subdivision evaluates each unique knot once without re-evaluating parent endpoints", (): void => {
    // Quarter-point zero q(0.25)=0 forces multi-level subdivision.
    const raw: Float64Array = Float64Array.of(
      0, -10 / 9, 47 / 9, -28 / 9,
      0, 0, 0, 0,
      0, 0, 0, 0,
      1, 0, -21, 20,
    );
    let coeffReads: number = 0;
    const coefficients = new Proxy(raw, {
      get(target, key) {
        if (typeof key === "string" && /^[0-9]+$/.test(key)) ++coeffReads;
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const damaged: IAutoMovieStagedCurve = {
      kind: "attitude",
      width: 4,
      times: Float64Array.of(0, 1),
      coefficients,
    };
    checkAttitude(damaged);
    const checkReads: number = coeffReads;
    coeffReads = 0;
    const repaired: IAutoMovieStagedCurve = unitAttitude(damaged);
    const pieces: number = repaired.times.length - 1;
    assert.ok(pieces >= 2, `expected subdivision, got ${pieces} pieces`);
    // Exactly checkReads for initial checkAttitude + 16 reads per unique knot (pieces + 1).
    // Re-evaluating both ends at every split level reads 32 * (2 * pieces - 1) instead of 16 * (pieces + 1).
    assert.equal(
      coeffReads - checkReads,
      16 * (pieces + 1),
      `expected ${16 * (pieces + 1)} projection coefficient reads for ${pieces} pieces, got ${coeffReads - checkReads}`,
    );
    const faults: string[] = [];
    checkCurve(repaired, ["curves", 0], (_segments, value, expected) => {
      faults.push(`${String(value)} != ${expected}`);
    });
    assert.deepEqual(faults, []);
  });
});
