import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../../conic/engineConicFieldJet/NUMBER";
import { curvatures } from "../../conic/engineConicPreparation/curvatures";
import { create } from "../../conic/engineViewConic/create";
import { point } from "./point";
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

describe("point", () => {
  test("places the weighted radius on the phase ray", () => {
    // 0.75 of radius 2 and 0.25 of radius 4 is radius 2.5.
    for (const [phi, expected] of [
      [0, [2.5, 0]],
      [Math.PI / 2, [0, 2.5]],
      [Math.PI, [-2.5, 0]],
    ] as const) {
      const p: [number, number] = point(at, phi);
      p.forEach((value: number, k: number): void =>
        assert.ok(Math.abs(value - expected[k]!) <= 1e-14, `phase ${phi}, component ${k}: ${value}`),
      );
    }
  });

  test("refuses malformed station data", () => {
    assert.throws(() => point({ ...at, weights: at.weights.slice(0, 1) }, 0), /malformed explicit source data/);
  });
});
