import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPoseState } from "../pose-joining/IPoseState";
import { subtractAttitude } from "../pose-joining/subtractAttitude";
import { checkCurve } from "../staged-motion/checkCurve";
import { unitAttitude } from "./unitAttitude";

describe("unitAttitude and subtractAttitude unit-sphere soundness", (): void => {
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
    for (let c: number = 3; c < 7; ++c) {
      assert.ok(Number.isFinite(state.values[c]!));
      assert.ok(Number.isFinite(state.rates[c]!));
      assert.ok(Math.abs(state.rates[c]!) < 10);
    }
    // Base + delta restores unit length.
    let norm2: number = 0;
    for (let c: number = 3; c < 7; ++c) {
      const sum: number = below.values[c]! + state.values[c]!;
      norm2 += sum * sum;
    }
    assert.ok(Math.abs(Math.sqrt(norm2) - 1) < 1e-12);
  });
});
