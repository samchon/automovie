import type { IAutoMovieHumanSeam } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamReflect } from "./humanSeamReflect";

describe("humanSeamReflect", () => {
  const jet: IAutoMovieHumanSeam.ISurfaceJet = {
    point: [1, 2, 3],
    along: [4, 5, 6],
    alongSecond: [7, 8, 9],
    across: [1, 3, 5],
    acrossSecond: [2, 4, 6],
    twist: [9, 7, 5],
  };

  test("mirrors the point and reverses the along parameter so the normal keeps its side", () => {
    assert.deepEqual(humanSeamReflect(jet), {
      point: [1, 2, -3],
      along: [-4, -5, 6],
      alongSecond: [7, 8, -9],
      across: [1, 3, -5],
      acrossSecond: [2, 4, -6],
      twist: [-9, -7, 5],
    });
    assert.deepEqual(humanSeamReflect(jet, 0).point, [-1, 2, 3]);
  });

  test("is an involution about every axis", () => {
    for (const axis of [0, 1, 2]) assert.deepEqual(humanSeamReflect(humanSeamReflect(jet, axis), axis), jet);
  });
});
