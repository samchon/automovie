import type { IAutoMovieSolidSurface } from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortChartPoint } from "./constructionKnownPortChartPoint";

describe("constructionKnownPortChartPoint", () => {
  const field = (domain?: [number, number]): IAutoMovieSolidSurface => ({
    name: "field",
    orientation: 1,
    ...(domain === undefined ? {} : { domain }),
    jet: (): IAutoMovieSolidSurface.IJet => ({
      p: [0, 0, 0],
      u: [1, 0, 0],
      v: [0, 1, 0],
      uu: [0, 0, 0],
      uv: [0, 0, 0],
      vv: [0, 0, 0],
    }),
  });

  test("admits chart points inside the domain, its ends included", () => {
    constructionKnownPortChartPoint(field([0, 10]), [5, 1]);
    constructionKnownPortChartPoint(field([0, 10]), [0, 1]);
    constructionKnownPortChartPoint(field([0, 10]), [10, 1]);
  });

  test("admits every station without a domain", () => {
    constructionKnownPortChartPoint(field(), [1e9, 0]);
  });

  test("refuses a station outside the domain", () => {
    assert.throws(() => constructionKnownPortChartPoint(field([0, 10]), [11, 0]), AutoMovieEngineLoftAdmissionError);
    assert.throws(
      () => constructionKnownPortChartPoint(field([0, 10]), [-1, 0]),
      /A known port map leaves its actual neighboring field domain\./,
    );
  });
});
