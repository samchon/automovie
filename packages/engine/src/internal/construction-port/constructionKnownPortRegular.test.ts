import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortRegular } from "./constructionKnownPortRegular";

describe("constructionKnownPortRegular", () => {
  const jet = (u: [number, number, number], v: [number, number, number]): IAutoMovieSolidSurface.IJet => ({
    p: [1, 2, 3],
    u,
    v,
    uu: [0, 0, 0],
    uv: [0, 0, 0],
    vv: [0, 0, 0],
  });

  test("passes a jet with a regular tangent plane through unchanged", () => {
    const regular: IAutoMovieSolidSurface.IJet = jet([1, 0, 0], [0, 3, 0]);
    assert.equal(constructionKnownPortRegular(regular), regular);
  });

  test("refuses parallel tangents", () => {
    assert.throws(() => constructionKnownPortRegular(jet([1, 2, 0], [-2, -4, 0])), AutoMovieEngineLoftAdmissionError);
  });

  test("refuses a vanished tangent", () => {
    assert.throws(
      () => constructionKnownPortRegular(jet([1, 0, 0], [0, 0, 0])),
      /The actual known-port query has no regular tangent plane\./,
    );
  });
});
