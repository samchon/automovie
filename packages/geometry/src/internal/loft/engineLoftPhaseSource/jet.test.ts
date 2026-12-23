import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../../conic/engineConicFieldJet/NUMBER";
import { curvatures } from "../../conic/engineConicPreparation/curvatures";
import { create } from "../../conic/engineViewConic/create";
import { jet } from "./jet";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

const E: number = Math.SQRT2 - 1;

/** The exact circle of radius r as a four-quarter conic. */
function circle(r: number): IAutoMovieViewConic.ICurve {
  return create([r, r, r, r], [E, E, E, E], curvatures(NUMBER, [r, r, r, r], [E, E, E, E]));
}

const at: IAutoMovieLoftPhaseSource.IStation = {
  source: { coordinates: [0, 1], curves: [circle(2), circle(4)], slopes: [], curvatures: [] },
  weights: [
    [0.75, 0.25],
    [-1, 1],
    [0, 0],
  ],
};

describe("jet", () => {
  test("weighs each circle's point, phase tangent and phase curvature per station order", () => {
    // A circle of radius r at phase 0 has p = (r, 0), p' = (0, r), p'' = (-r, 0);
    // the value row weighs radii 2 and 4 to 2.5, the slope row to 2.
    const rows: number[][] = jet(at, 0);
    const expected: number[][] = [
      [2.5, 0, 0, 2.5, -2.5, 0],
      [2, 0, 0, 2, -2, 0],
      [0, 0, 0, 0, 0, 0],
    ];
    rows.forEach((row: number[], i: number): void =>
      row.forEach((value: number, k: number): void =>
        assert.ok(Math.abs(value - expected[i]![k]!) <= 1e-11, `row ${i}, component ${k}: ${value}`),
      ),
    );
  });

  test("refuses malformed station data", () => {
    assert.throws(() => jet({ ...at, weights: [[1, 0], [0, 0], [0]] }, 0), /malformed explicit source data/);
  });
});
