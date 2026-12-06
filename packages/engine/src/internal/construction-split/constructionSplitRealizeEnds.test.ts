import type { IAutoMovieConstructionBandEdge, IAutoMovieSolidSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionSplitRealizeEnds } from "./constructionSplitRealizeEnds";

describe("constructionSplitRealizeEnds", () => {
  const surface: IAutoMovieSolidSurface = {
    name: "child",
    orientation: 1,
    jet: (): IAutoMovieSolidSurface.IJet => ({
      p: [0, 0, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    }),
  };
  // The child's rail stands at station 5 + clock, its phase twice the clock.
  const edge: IAutoMovieConstructionBandEdge = {
    surface,
    rail: (clock: number): [number, number] => [5 + clock, 2 * clock],
    clock: (phase: number): number => phase / 2,
  };

  test("reads chords on both sides without a carried edge", () => {
    assert.deepEqual(constructionSplitRealizeEnds(undefined, 8, 40), { band: {}, child: {} });
  });

  test("maps a point past the band's end to the child's rail at its clock", () => {
    const { band } = constructionSplitRealizeEnds(edge, 8, 40);
    assert.equal(band.exact?.count, 8);
    assert.deepEqual(band.exact?.across(99, 1.5), [6.5, 3]);
  });

  test("maps a point past the child's rail to the band's end at the matching clock", () => {
    const { child } = constructionSplitRealizeEnds(edge, 8, 40);
    assert.equal(child.exact?.count, 8);
    assert.deepEqual(child.exact?.across(99, 3), [40, 1.5]);
  });
});
