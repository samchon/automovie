import { AutoMovieEngineFilmTolerance } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { halve } from "./halve";

describe("halve", () => {
  test("returns the low end when the condition never holds and the high end when it always does", () => {
    assert.equal(halve(0.2, 0.8, () => false), 0.2);
    assert.equal(halve(0.2, 0.8, () => true), 0.8);
  });

  test("finds the boundary of a monotone condition to the film's refinement", () => {
    const found: number = halve(0, 1, (value: number): boolean => value < 0.3141);
    assert.ok(found >= 0.3141 && found - 0.3141 <= AutoMovieEngineFilmTolerance.REFINEMENT, `found ${found}`);
  });
});
