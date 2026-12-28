import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import * as Cubic from "./AutoMovieGeometryCubicPieceOperations";

const near = (left: number, right: number, error: number = 1e-12): void =>
  assert.ok(Math.abs(left - right) <= error, `${left} is not ${right}`);

describe("AutoMovieGeometryCubicPieceOperations", (): void => {
  test("constant and affine pieces survive a duration whose square rounds to zero", () => {
    const piece = new Float64Array(4);
    for (const h of [1e-170, Number.MIN_VALUE]) {
      for (const rate of [0, 1]) {
        Cubic.writeCubicPiece(piece, 0, h, 0, rate, rate * h, rate);
        assert.deepEqual([...piece], [0, rate, 0, 0]);
        assert.equal(Cubic.cubicValue(piece, 0, h), rate * h);
        assert.equal(Cubic.cubicRate(piece, 0, h), rate);
      }
    }
  });

  test("a long piece retains a representable cubic even when the squared duration overflows", () => {
    const piece = new Float64Array(4);
    Cubic.writeCubicPiece(piece, 0, 1e160, 0, 0, 0, 1e100);
    near(piece[3]! / 1e-220, 1);
    near(Cubic.cubicValue(piece, 0, 5e159) / 1e260, -0.125);
  });

  test("only the final right side and its hold read a terminal jump with the last rise", () => {
    for (const count of [1, 4, 8]) {
      let reads = 0;
      const curve = {
        kind: "scalar" as const, width: 1 as const, times: Float64Array.of(1, 3),
        coefficients: Float64Array.of(5, 2, 0, 0),
        get terminal(): Float64Array {
          ++reads;
          return Float64Array.of(23);
        },
        ...(count > 1 && { repeats: { count, rise: Float64Array.of(4) } }),
      };
      const value = new Float64Array(2);
      const rate = new Float64Array(2);
      const check = (second: number, side: "left" | "right", x: number, v: number): void => {
        Cubic.readStagedCurve(curve, second, side, value, rate, 1);
        assert.deepEqual([...value, ...rate], [0, x, 0, v]);
      };
      check(0, "right", 5, 0);
      for (let i = 1; i <= count; ++i) {
        check(1 + 2 * i, "left", 5 + 4 * i, 2);
        if (i < count) check(1 + 2 * i, "right", 5 + 4 * i, 2);
      }
      assert.equal(reads, 0);
      const final = 23 + 4 * (count - 1);
      check(1 + 2 * count, "right", final, 0);
      check(2 + 2 * count, "left", final, 0);
      assert.equal(reads, 2);
      assert.equal(Cubic.stagedCurveVariation(curve), final - 5);
      assert.equal(reads, 3);
    }
  });

  test("a written piece has the values and rates that were asked at both ends", (): void => {
    const piece: Float64Array = new Float64Array(8);
    Cubic.writeCubicPiece(piece, 4, 0.5, 2, -3, 5, 7);
    near(Cubic.cubicValue(piece, 4, 0), 2);
    near(Cubic.cubicRate(piece, 4, 0), -3);
    near(Cubic.cubicValue(piece, 4, 0.5), 5);
    near(Cubic.cubicRate(piece, 4, 0.5), 7);
    assert.deepEqual([...piece.subarray(0, 4)], [0, 0, 0, 0]);
  });

  test("a piece that begins later is the same curve, also written over itself", (): void => {
    // 1 - 2u + 3u^2 - u^3
    const piece: Float64Array = Float64Array.of(1, -2, 3, -1);
    const later: Float64Array = new Float64Array(4);
    Cubic.restartCubicPiece(later, 0, piece, 0, 2);
    // At u = 2 + v: 1 - 2v - 3v^2 - v^3
    assert.deepEqual([...later], [1, -2, -3, -1]);
    Cubic.restartCubicPiece(piece, 0, piece, 0, 2);
    assert.deepEqual([...piece], [...later]);
  });

  test("ranges and ways count the places where a curve turns back", (): void => {
    // u^3 - 3u turns at -1 and 1, where it is 2 and -2.
    const piece: Float64Array = Float64Array.of(0, -3, 0, 1);
    assert.deepEqual(Cubic.cubicTurns(piece, 0, -2, 2), [-1, 1]);
    const range: Cubic.ICubicRange = Cubic.cubicRange(piece, 0, -1.5, 1.5);
    near(range.least, -2);
    near(range.leastAt, 1);
    near(range.greatest, 2);
    near(range.greatestAt, -1);
    // From -2 to 2 it goes 4 up, 4 down and 4 up.
    near(Cubic.cubicTravel(piece, 0, -2, 2), 12);
    // Its rate 3u^2 - 3 is least at 0, its acceleration 6u greatest at the end.
    near(Cubic.cubicRange(piece, 0, -2, 1, 1).least, -3);
    near(Cubic.cubicRange(piece, 0, -2, 1, 1).greatest, 9);
    near(Cubic.cubicRange(piece, 0, -2, 1, 2).greatest, 6);
    // Over one second alone nothing turns and nothing moves.
    assert.equal(Cubic.cubicRange(piece, 0, 1, 1).least, -2);
    assert.equal(Cubic.cubicTravel(piece, 0, 1, 1), 0);
  });

  test("a second on a knot belongs to the piece of its side", (): void => {
    const times: Float64Array = Float64Array.of(1, 2, 4);
    assert.deepEqual(Cubic.locateCurvePiece(times, 2, "left"), { piece: 0, pass: 0, seconds: 1, outside: false });
    assert.deepEqual(Cubic.locateCurvePiece(times, 2, "right"), { piece: 1, pass: 0, seconds: 0, outside: false });
    // Each end belongs to the curve from its inner side alone.
    assert.deepEqual(Cubic.locateCurvePiece(times, 1, "left"), { piece: 0, pass: 0, seconds: 0, outside: true });
    assert.deepEqual(Cubic.locateCurvePiece(times, 1, "right"), { piece: 0, pass: 0, seconds: 0, outside: false });
    assert.deepEqual(Cubic.locateCurvePiece(times, 4, "left"), { piece: 1, pass: 0, seconds: 2, outside: false });
    assert.deepEqual(Cubic.locateCurvePiece(times, 4, "right"), { piece: 1, pass: 0, seconds: 2, outside: true });
    assert.deepEqual(Cubic.locateCurvePiece(times, 9, "left"), { piece: 1, pass: 0, seconds: 2, outside: true });
  });

  test("every knot of every pass is found on its own side", (): void => {
    // Periods that no binary number holds put a rounded remainder on either side.
    for (const period of [0.1, 0.7, 1.1, 1 / 3]) {
      const times: Float64Array = Float64Array.of(0.3, 0.3 + period * 0.4, 0.3 + period);
      for (let pass: number = 0; pass < 500; ++pass) {
        const second: number = Cubic.curveKnotSecond(times, 1, pass);
        const right: Cubic.ICurveSpot = Cubic.locateCurvePiece(times, second, "right", 500);
        assert.deepEqual([right.pass, right.piece, right.seconds], [pass, 1, 0]);
        const left: Cubic.ICurveSpot = Cubic.locateCurvePiece(times, second, "left", 500);
        assert.deepEqual([left.pass, left.piece], [pass, 0]);
      }
    }
  });

  test("a curve that comes again rises with each pass and rests at its ends", (): void => {
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar",
      width: 1,
      times: Float64Array.of(1, 3),
      // 5 + 2u over two seconds rises by 4 in each pass.
      coefficients: Float64Array.of(5, 2, 0, 0),
      repeats: { count: 3, rise: Float64Array.of(4) },
    };
    const read = (second: number, side: "left" | "right" = "right"): readonly number[] => {
      const value: Float64Array = new Float64Array(2);
      const rate: Float64Array = new Float64Array(2);
      Cubic.readStagedCurve(curve, second, side, value, rate, 1);
      return [value[1]!, rate[1]!];
    };
    assert.deepEqual(read(0), [5, 0]);
    assert.deepEqual(read(1), [5, 2]);
    assert.deepEqual(read(4), [11, 2]);
    assert.deepEqual(read(7, "left"), [17, 2]);
    assert.deepEqual(read(7), [17, 0]);
    assert.deepEqual(read(20), [17, 0]);
  });
});
