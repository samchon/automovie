import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../../conic/engineConicFieldJet/NUMBER";
import { curvatures } from "../../conic/engineConicPreparation/curvatures";
import { create } from "../../conic/engineViewConic/create";
import { station } from "./station";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

const E: number = Math.SQRT2 - 1;

/** The exact circle of radius r as a four-quarter conic. */
function circle(r: number): IAutoMovieViewConic.ICurve {
  return create([r, r, r, r], [E, E, E, E], curvatures(NUMBER, [r, r, r, r], [E, E, E, E]));
}

/** Two stations whose cardinal weights are linear in the coordinate. */
const source: IAutoMovieLoftPhaseSource.ISource = {
  coordinates: [0, 1],
  curves: [circle(2), circle(4)],
  slopes: [
    [-1, 1],
    [-1, 1],
  ],
  curvatures: [
    [0, 0],
    [0, 0],
  ],
};

function close(actual: readonly (readonly number[])[], expected: number[][]): void {
  actual.forEach((row: readonly number[], i: number): void =>
    row.forEach((value: number, k: number): void =>
      assert.ok(Math.abs(value - expected[i]![k]!) <= 1e-12, `row ${i}, weight ${k}: ${value}`),
    ),
  );
}

describe("station", () => {
  test("interpolates the cardinal weights and their coordinate derivatives", () => {
    const at: IAutoMovieLoftPhaseSource.IStation = station(source, 0.25);
    assert.equal(at.source, source);
    close(at.weights, [
      [0.75, 0.25],
      [-1, 1],
      [0, 0],
    ]);
  });

  test("chains the coordinate derivatives into station derivatives", () => {
    // d/ds = 0.5 d/dq and d2/ds2 = 0.25 d2/dq2 + 2 d/dq.
    close(station(source, 0.5, [0.5, 2]).weights, [
      [0.5, 0.5],
      [-0.5, 0.5],
      [-2, 2],
    ]);
  });

  test("refuses a station outside the coordinates and malformed endpoint jets", () => {
    assert.throws(() => station(source, -0.1), /native phase station has no in-domain coordinate 2-jet/);
    assert.throws(() => station(source, 1.1), /native phase station has no in-domain coordinate 2-jet/);
    assert.throws(
      () => station({ ...source, slopes: [[-1], [-1, 1]] }, 0.5),
      /native phase endpoint has malformed cardinal jets/,
    );
  });
});
