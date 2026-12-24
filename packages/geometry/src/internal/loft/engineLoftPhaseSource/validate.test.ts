import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../../conic/engineConicFieldJet/NUMBER";
import { curvatures } from "../../conic/engineConicPreparation/curvatures";
import { create } from "../../conic/engineViewConic/create";
import { validate } from "./validate";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

const E: number = Math.SQRT2 - 1;

/** The exact circle of radius r as a four-quarter conic. */
function circle(r: number): IAutoMovieViewConic.ICurve {
  return create([r, r, r, r], [E, E, E, E], curvatures(NUMBER, [r, r, r, r], [E, E, E, E]));
}

const station: IAutoMovieLoftPhaseSource.IStation = {
  source: { coordinates: [0, 1], curves: [circle(2), circle(4)], slopes: [], curvatures: [] },
  weights: [
    [0.75, 0.25],
    [-1, 1],
    [0, 0],
  ],
};

describe("validate", () => {
  test("admits three weight rows over two or more admitted curves", () => {
    validate(station);
  });

  test("refuses a single curve, missing or short rows and a failed curve", () => {
    for (const at of [
      { ...station, source: { ...station.source, curves: [circle(2)] }, weights: [[1], [0], [0]] },
      { ...station, weights: station.weights.slice(0, 2) },
      { ...station, weights: [[0.75, 0.25], [-1], [0, 0]] },
      { ...station, source: { ...station.source, curves: [circle(2), { quarters: [], failure: "refused" }] } },
    ] satisfies IAutoMovieLoftPhaseSource.IStation[])
      assert.throws(() => validate(at), /native phase station has malformed explicit source data/);
  });
});
