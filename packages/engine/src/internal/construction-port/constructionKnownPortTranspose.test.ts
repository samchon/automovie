import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSolidSurface } from "@automovie/interface";


import { constructionKnownPortTranspose } from "./constructionKnownPortTranspose";

describe("constructionKnownPortTranspose", () => {
  const jet: IAutoMovieSolidSurface.IJet = {
    p: [1, 2, 3], u: [4, 5, 6], v: [7, 8, 9], uu: [10, 11, 12], uv: [13, 14, 15], vv: [16, 17, 18],
  };

  test("swaps the two parameters' derivatives and keeps the point and mixed term", () => {
    assert.deepEqual(constructionKnownPortTranspose(jet), {
      p: [1, 2, 3], u: [7, 8, 9], v: [4, 5, 6], uu: [16, 17, 18], uv: [13, 14, 15], vv: [10, 11, 12],
    });
  });

  test("is an involution", () => {
    assert.deepEqual(constructionKnownPortTranspose(constructionKnownPortTranspose(jet)), jet);
  });
});
