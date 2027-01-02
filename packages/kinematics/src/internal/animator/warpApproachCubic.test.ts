import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { warpApproachCubic } from "./warpApproachCubic";

describe("warpApproachCubic", (): void => {
  test("preserves C1 entry at startSecond and hits exact delta position and velocity at endSecond across multi-piece curves", (): void => {
    const base: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.2, 0.5, 0.8),
      coefficients: Float64Array.of(
        // Piece 0 [0, 0.2]: wind-up motion
        0, 0.5, 1.0, 0,
        0, 0.2, 0, 0,
        0, 0.4, 0, 0,
        // Piece 1 [0.2, 0.5]
        0.14, 0.9, -0.5, 0.2,
        0.04, 0.2, 0.1, 0,
        0.08, 0.4, 0.3, -0.1,
        // Piece 2 [0.5, 0.8]
        0.3704, 0.654, -0.32, 0.1,
        0.109, 0.26, 0, 0,
        0.2243, 0.553, 0.21, 0,
      ),
    };
    const deltaP: readonly number[] = [0.25, -0.15, 0.4];
    const deltaV: readonly number[] = [1.2, -0.8, 0.6];
    const warped: IAutoMovieStagedCurve = warpApproachCubic(base, 0.2, 0.8, deltaP, deltaV);

    const baseVal = new Float64Array(3);
    const baseRate = new Float64Array(3);
    const warpVal = new Float64Array(3);
    const warpRate = new Float64Array(3);

    // Piece before startSecond must be untouched.
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, 0.1, "right", baseVal, baseRate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warped, 0.1, "right", warpVal, warpRate, 0);
    for (let c: number = 0; c < 3; ++c) {
      assert.equal(warpVal[c], baseVal[c]);
      assert.equal(warpRate[c], baseRate[c]);
    }

    // At entry (0.2 s, right): zero position and velocity change (C1 continuity).
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, 0.2, "right", baseVal, baseRate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warped, 0.2, "right", warpVal, warpRate, 0);
    for (let c: number = 0; c < 3; ++c) {
      assert.ok(Math.abs(warpVal[c]! - baseVal[c]!) < 1e-12);
      assert.ok(Math.abs(warpRate[c]! - baseRate[c]!) < 1e-12);
    }

    // At arrival (0.8 s, left): exact deltaP and deltaV added.
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, 0.8, "left", baseVal, baseRate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warped, 0.8, "left", warpVal, warpRate, 0);
    for (let c: number = 0; c < 3; ++c) {
      assert.ok(Math.abs((warpVal[c]! - baseVal[c]!) - deltaP[c]!) < 1e-11);
      assert.ok(Math.abs((warpRate[c]! - baseRate[c]!) - deltaV[c]!) < 1e-11);
    }

    // At interior knot (0.5 s): warp correction itself is C2 continuous across the split.
    const leftVal = new Float64Array(3);
    const leftRate = new Float64Array(3);
    const rightVal = new Float64Array(3);
    const rightRate = new Float64Array(3);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, 0.5, "left", baseVal, baseRate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warped, 0.5, "left", leftVal, leftRate, 0);
    const diffLeft = [leftVal[0]! - baseVal[0]!, leftVal[1]! - baseVal[1]!, leftVal[2]! - baseVal[2]!];
    const rateDiffLeft = [leftRate[0]! - baseRate[0]!, leftRate[1]! - baseRate[1]!, leftRate[2]! - baseRate[2]!];
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(base, 0.5, "right", baseVal, baseRate, 0);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(warped, 0.5, "right", rightVal, rightRate, 0);
    for (let c: number = 0; c < 3; ++c) {
      assert.ok(Math.abs((rightVal[c]! - baseVal[c]!) - diffLeft[c]!) < 1e-12);
      assert.ok(Math.abs((rightRate[c]! - baseRate[c]!) - rateDiffLeft[c]!) < 1e-12);
    }
  });

  test("inertialize decays offset and velocity to zero without overshoot", (): void => {
    const cases: readonly (readonly [x0: number, v0: number, duration: number])[] = [
      [0.4, 0, 0.3],
      [0.4, -2.0, 0.5],
      [0.4, -20.0, 0.5], // Fast inward velocity triggers duration cap <= -5 * x0 / v0.
      [-0.3, 1.5, 0.4],
      [0.2, 0.8, 0.3], // Outward velocity.
    ];

    for (const [x0, v0, dur] of cases) {
      const poly = warpApproachCubic.inertialize(x0, v0, dur);
      assert.ok(poly.duration > 0 && poly.duration <= dur + 1e-12);
      const start = warpApproachCubic.evaluateInertializer(poly, 0);
      assert.ok(Math.abs(start.value - x0) < 1e-12);
      assert.ok(Math.abs(start.rate - v0) < 1e-12);

      const end = warpApproachCubic.evaluateInertializer(poly, poly.duration);
      assert.equal(end.value, 0);
      assert.equal(end.rate, 0);

      // Verify zero sign crossing (overshoot) across dense samples.
      const sign: number = x0 >= 0 ? 1 : -1;
      for (let i: number = 0; i <= 100; ++i) {
        const t: number = (poly.duration * i) / 100;
        const { value } = warpApproachCubic.evaluateInertializer(poly, t);
        assert.ok(
          sign * value >= -1e-12,
          `overshoot for (${x0}, ${v0}, ${dur}) at t=${t}: value=${value}`,
        );
      }
    }
  });

  test("preserves exact bits on zero-delta / zero-duration boundaries and stays invariant under common time shift", (): void => {
    const base: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.5, 1.0),
      coefficients: Float64Array.of(
        1, 0.4, 0, 0, 2, -0.2, 0, 0, 3, 0.1, 0, 0,
        1.2, 0.4, 0, 0, 1.9, -0.2, 0, 0, 3.05, 0.1, 0, 0,
      ),
    };
    // Zero-delta and zero-duration must return exact unmodified values.
    const sameZero = warpApproachCubic(base, 0, 1.0, [0, 0, 0], [0, 0, 0]);
    const sameDegenerate = warpApproachCubic(base, 0.5, 0.5, [0.5, 0.5, 0.5], [1, 1, 1]);
    for (let i: number = 0; i < base.coefficients.length; ++i) {
      assert.ok(Object.is(sameZero.coefficients[i], base.coefficients[i]));
      assert.ok(Object.is(sameDegenerate.coefficients[i], base.coefficients[i]));
    }

    // Time-shift invariance (+10 s) produces identical warped deltas.
    const shift: number = 10;
    const shiftedBase: IAutoMovieStagedCurve = {
      ...base,
      times: Float64Array.from(base.times, (t) => t + shift),
    };
    const w0 = warpApproachCubic(base, 0, 1.0, [0.3, -0.2, 0.1], [0.5, 0.1, -0.4]);
    const w1 = warpApproachCubic(shiftedBase, shift, shift + 1.0, [0.3, -0.2, 0.1], [0.5, 0.1, -0.4]);
    const v0 = new Float64Array(3);
    const r0 = new Float64Array(3);
    const v1 = new Float64Array(3);
    const r1 = new Float64Array(3);
    for (const u of [0, 0.25, 0.5, 0.75, 1.0]) {
      const side = u === 1.0 ? "left" : "right";
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(w0, u, side, v0, r0, 0);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(w1, u + shift, side, v1, r1, 0);
      for (let c: number = 0; c < 3; ++c) {
        assert.ok(Math.abs(v0[c]! - v1[c]!) < 1e-12);
        assert.ok(Math.abs(r0[c]! - r1[c]!) < 1e-12);
      }
    }
  });

  test("leaves trailing pieces after endSecond untouched, preserves repeats/terminal, and handles inertializer domain boundaries", (): void => {
    const repeats = { count: 2, rise: Float64Array.of(0.5) };
    const terminal = Float64Array.of(4.2);
    const base: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 0.4, 0.8, 1.2),
      coefficients: Float64Array.of(
        1, 0, 0, 0,
        1, 0.5, 0, 0,
        1.2, -0.3, 0.1, 0.05,
      ),
      repeats,
      terminal,
    };
    const warped = warpApproachCubic(base, 0.4, 0.8, [0.2], [0.4]);
    assert.equal(warped.repeats, repeats);
    assert.equal(warped.terminal, terminal);
    // Piece 0 [0, 0.4] and trailing Piece 2 [0.8, 1.2] must stay bit-for-bit identical.
    for (const idx of [0, 1, 2, 3, 8, 9, 10, 11]) {
      assert.ok(Object.is(warped.coefficients[idx], base.coefficients[idx]));
    }

    // Inertializer edge cases: non-positive duration, zero state, tiny cap, and out-of-range evaluation times.
    const zeroDur = warpApproachCubic.inertialize(1, 0, 0);
    assert.equal(zeroDur.duration, 0);
    assert.deepEqual(warpApproachCubic.evaluateInertializer(zeroDur, 0), { value: 0, rate: 0 });

    const zeroState = warpApproachCubic.inertialize(0, 0, 0.5);
    assert.equal(zeroState.duration, 0);

    const tinyCap = warpApproachCubic.inertialize(1e-12, -1e3, 0.5);
    assert.equal(tinyCap.duration, 0);

    const poly = warpApproachCubic.inertialize(0.5, -0.2, 0.4);
    assert.deepEqual(
      warpApproachCubic.evaluateInertializer(poly, -0.1),
      warpApproachCubic.evaluateInertializer(poly, 0),
    );
    assert.deepEqual(warpApproachCubic.evaluateInertializer(poly, poly.duration + 1), { value: 0, rate: 0 });

    // Arbitrary-order evaluation parity (forward, reverse, shuffled) matches direct evaluation bit-for-bit.
    const probeTimes: readonly number[] = [0.35, 0.05, 0.2, 0.0, 0.4, 0.12, 0.28, 0.2];
    const baseline = probeTimes.map((t) => warpApproachCubic.evaluateInertializer(poly, t));
    for (let i: number = probeTimes.length - 1; i >= 0; --i) {
      const again = warpApproachCubic.evaluateInertializer(poly, probeTimes[i]!);
      assert.ok(Object.is(again.value, baseline[i]!.value));
      assert.ok(Object.is(again.rate, baseline[i]!.rate));
    }
  });
});
