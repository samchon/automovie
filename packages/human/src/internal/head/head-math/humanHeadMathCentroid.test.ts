import type { IAutoMovieHumanHeadMath } from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathCentroid } from "./humanHeadMathCentroid";

test("Head loop centroid is the mean of its vertices", () => {
  const square: IAutoMovieHumanHeadMath.P2[] = [
    [1, 3],
    [5, 3],
    [5, 7],
    [1, 7],
  ];
  assert.deepEqual(humanHeadMathCentroid(square), [3, 5]);
});

test("Head loop centroid is the vertex mean, not the area centroid", () => {
  // Three points crowd one corner of the triangle: the vertex mean moves
  // there while the area centroid would not.
  const loop: IAutoMovieHumanHeadMath.P2[] = [
    [0, 0],
    [0, 0],
    [0, 0],
    [8, 0],
    [0, 8],
  ];
  assert.deepEqual(humanHeadMathCentroid(loop), [1.6, 1.6]);
});
