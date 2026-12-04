import assert from "node:assert/strict";
import { test } from "node:test";

import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { sampleHumanDigitKnots } from "./sampleHumanDigitKnots";

test("Digit knots use cyclic neighbours on both sides of the seam", () => {
  const controls: AutoMovieVector2Tuple[] = [
    [0, 0],
    [6, 0],
    [0, 12],
    [-6, -6],
  ];
  const expected: AutoMovieVector2Tuple[] = [
    [0, -1],
    [4, 2],
    [0, 7],
    [-4, -2],
  ];

  assert.deepEqual(sampleHumanDigitKnots(controls), expected);
});
