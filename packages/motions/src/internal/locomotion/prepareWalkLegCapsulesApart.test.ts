import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWalkLegCapsulesApart } from "./prepareWalkLegCapsulesApart";

/** Rounding of a segment-to-segment distance, metres. */
const ROUNDING: number = 1e-12;

function p(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}

describe("prepareWalkLegCapsulesApart", () => {
  // The least distance between two segments (Ericson 2005, Real-Time
  // Collision Detection, 5.1.9), against the axis from (-1, 0, 0) to (1, 0, 0).
  const apart: (from: IAutoMovieVector3, to: IAutoMovieVector3) => number =
    prepareWalkLegCapsulesApart(p(-1, 0, 0), p(1, 0, 0));

  test("reads the distance to parallel, crossing, skew, collinear and point segments", () => {
    const cases: [string, IAutoMovieVector3, IAutoMovieVector3, number][] = [
      ["parallel 0.3 m above", p(-1, 0.3, 0), p(1, 0.3, 0), 0.3],
      ["crossing", p(0, -1, 0), p(0, 1, 0), 0],
      ["skew 0.2 m off in z", p(0, -1, 0.2), p(0, 1, 0.2), 0.2],
      ["collinear from 1 m past the end", p(2, 0, 0), p(3, 0, 0), 1],
      ["a point 0.4 m above the middle", p(0, 0.4, 0), p(0, 0.4, 0), 0.4],
    ];
    for (const [name, from, to, expected] of cases)
      assert.ok(Math.abs(apart(from, to) - expected) <= ROUNDING, name);
  });
});
