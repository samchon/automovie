import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { findSwings } from "./findSwings";

describe("A correction that grows from nothing to a pose with a rate", (): void => {
  test("swings to the other side by the closed form when the rate alone asks for it", (): void => {
    // From nothing to nothing with the rate v over h seconds a cubic goes 4/27 v h to the other side.
    const [swing, ...others] = findSwings(coordinateOf(curveOf([0, [0], [0]], [2, [0], [3]], [5, [1], [0]])), true, false);
    assert.deepEqual(others, []);
    near(swing!.amount, (4 / 27) * 3 * 2);
    near(swing!.second, (2 / 3) * 2);
    assert.deepEqual([swing!.body, swing!.freedom, swing!.knot], [4, 0, 2]);
  });

  test("stays between nothing and its pose without a rate, and is read only at an end with nothing", (): void => {
    const still = coordinateOf(curveOf([0, [0], [0]], [1, [6], [0]], [3, [0], [0]]));
    assert.deepEqual(findSwings(still, true, true), []);
    const quick = coordinateOf(curveOf([0, [0], [0]], [1, [6], [-12]], [3, [0], [0]]));
    assert.deepEqual(findSwings(quick, false, false), []);
    assert.equal(findSwings(quick, true, true).length, 2);
  });

  test("a place swings along its rate, whatever its direction is", (): void => {
    const rate: readonly number[] = [1.2, 0, 1.6];
    const place: IAutoMovieStagedCurve = { ...curveOf([0, [0, 0, 0], [0, 0, 0]], [1, [0, 0.4, 0], rate]), kind: "place", width: 3 };
    const [swing] = findSwings({ body: 0, place, attitude: null, coordinates: [] }, true, false);
    near(swing!.amount, (4 / 27) * 2);
    assert.equal(swing!.freedom, "place");
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function coordinateOf(curve: IAutoMovieStagedCurve): Parameters<typeof findSwings>[0] {
  return { body: 4, place: null, attitude: null, coordinates: [curve, null] };
}

/** A curve through knots with their seconds, values and rates. */
function curveOf(...knots: readonly (readonly [second: number, value: readonly number[], rate: readonly number[]])[]): IAutoMovieStagedCurve {
  const width: number = knots[0]![1].length;
  const coefficients: Float64Array = new Float64Array(4 * width * (knots.length - 1));
  knots.slice(1).forEach(([end, to, toRate], piece): void => {
    const [start, from, fromRate] = knots[piece]!;
    for (let component: number = 0; component < width; ++component)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * (width * piece + component), end - start, from[component]!, fromRate[component]!, to[component]!, toRate[component]!,
      );
  });
  return { kind: "scalar", width: 1, times: Float64Array.from(knots, ([second]) => second), coefficients };
}
