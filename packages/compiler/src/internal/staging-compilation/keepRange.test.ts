import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { keepRange } from "./keepRange";

const { cubicRange, cubicRate, writeCubicPiece } = AutoMovieGeometryCubicPieceOperations;

/** End of the range. */
const LEAST: number = -20;

/** Way past it that counts as none. */
const SLACK: number = 0.001;

describe("A coordinate that leaves its range between two solved seconds", (): void => {
  test("rests at the end of the range where nothing reads it, however far it went", (): void => {
    assert.ok(lowestOf(keepRange(dipOf(3), LEAST, 40, () => false, SLACK)) >= LEAST - SLACK);
  });

  test("keeps its curve where it goes no further than what counts as none", (): void => {
    for (const isRead of [true, false]) {
      const curve: IAutoMovieStagedCurve = dipOf(0.0009);
      assert.equal(keepRange(curve, LEAST, 40, () => isRead, SLACK), curve);
      // So does a rate that a solve has left at the end of the range.
      const stopped: IAutoMovieStagedCurve = curveOf([0, LEAST + 1, -2], [0.1, LEAST, -1e-8], [0.2, LEAST + 1, 2]);
      assert.equal(keepRange(stopped, LEAST, 40, () => isRead, SLACK), stopped);
    }
  });

  test("stops at the end of the range where it would lead on to a breach, and stays smooth", (): void => {
    const curve: IAutoMovieStagedCurve = curveOf([0, LEAST + 1, -2], [1, LEAST, -5], [2, LEAST + 1, 2]);
    const kept: IAutoMovieStagedCurve = keepRange(curve, LEAST, 40, () => false, SLACK);
    assert.ok(lowestOf(curve) < LEAST - SLACK);
    assert.ok(lowestOf(kept) >= LEAST - SLACK);
    const at: number = kept.times.indexOf(1);
    assert.ok(Math.abs(cubicRate(kept.coefficients, 4 * (at - 1), 1 - kept.times[at - 1]!)) < 1e-9);
    assert.equal(kept.coefficients[4 * at + 1], 0);
  });

  test("a knot outside takes the end of the range, and what lies inside beside it keeps its numbers", (): void => {
    const curve: IAutoMovieStagedCurve = curveOf([0, LEAST + 5, -3], [1, LEAST - 2, 0.5], [2, LEAST + 4, 1]);
    const kept: IAutoMovieStagedCurve = keepRange(curve, LEAST, 40, () => false, SLACK);
    assert.ok(lowestOf(kept) >= LEAST - SLACK);
    assert.deepEqual([kept.coefficients[0], kept.coefficients[1]], [LEAST + 5, -3]);
    assert.equal(kept.coefficients[4 * kept.times.indexOf(1)], LEAST);
  });

  test("is looked at in every pass of a curve that comes again, and each pass is kept", (): void => {
    const pass: IAutoMovieStagedCurve = curveOf([0, 0, 0], [1, 10, 0]);
    const climbing = (count: number): IAutoMovieStagedCurve => ({ ...pass, repeats: { count, rise: Float64Array.of(10) } });
    // Four passes end at 40, which is the greatest value. The fifth would go on to 50.
    const inside: IAutoMovieStagedCurve = climbing(4);
    assert.equal(keepRange(inside, LEAST, 40, () => false, SLACK), inside);
    const kept: IAutoMovieStagedCurve = keepRange(climbing(5), LEAST, 40, () => false, SLACK);
    assert.equal(kept.repeats, undefined);
    assert.deepEqual([kept.times[0], kept.times.at(-1)], [0, 5]);
    assert.ok(highestOf(kept) <= 40 + SLACK);
    assert.equal(kept.coefficients[4 * kept.times.indexOf(2)], 20);
  });

  test("is left for a solve where something reads it and it went further", (): void => {
    for (const curve of [
      dipOf(0.002),
      curveOf([0, LEAST + 1, -2], [1, LEAST, -5], [2, LEAST + 1, 2]),
      curveOf([0, LEAST + 5, -3], [1, LEAST - 2, 0.5], [2, LEAST + 4, 1]),
    ])
      assert.equal(keepRange(curve, LEAST, 40, () => true, SLACK), curve);
  });
});

/** A parabola over one second that begins and ends as far inside the range as it leaves it in the middle. */
function dipOf(depth: number): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(4);
  writeCubicPiece(coefficients, 0, 1, LEAST + depth, -8 * depth, LEAST + depth, 8 * depth);
  return { kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients };
}

/** A curve through knots with their seconds, values and rates. */
function curveOf(...knots: readonly (readonly [second: number, value: number, rate: number])[]): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(4 * (knots.length - 1));
  knots.slice(1).forEach(([end, to, toRate], piece): void => {
    const [start, from, fromRate] = knots[piece]!;
    writeCubicPiece(coefficients, 4 * piece, end - start, from, fromRate, to, toRate);
  });
  return { kind: "scalar", width: 1, times: Float64Array.from(knots, ([second]) => second), coefficients };
}

function highestOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  return Array.from(times.slice(1), (end, piece) => cubicRange(coefficients, 4 * piece, 0, end - times[piece]!).greatest).reduce((a, b) => Math.max(a, b));
}

function lowestOf({ times, coefficients }: IAutoMovieStagedCurve): number {
  return Array.from(times.slice(1), (end, piece) => cubicRange(coefficients, 4 * piece, 0, end - times[piece]!).least).reduce((a, b) => Math.min(a, b));
}
