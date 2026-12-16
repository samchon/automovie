import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { advanceHumanBoneFan } from "./advanceHumanBoneFan";

test("orthogonal directions bisect at 45 degrees regardless of bone lengths and translations", (): void => {
  const point: AutoMovieVector3Tuple = advanceHumanBoneFan([3, -2, 5], [
    [[7, 2, 0], [7, 2, 128]],
    [[0, 0, 4], [1, 0, 4]],
  ], 3 * Math.SQRT2);
  // The two legs of this displacement are each 3 mm. Allow the final
  // normalisation and translation a few binary64 operations at 8 mm.
  assert.ok(Math.hypot(point[0] - 6, point[1] + 2, point[2] - 8) < 32 * Number.EPSILON);
});

test("refuses undefined directions and nonrepresentable extensions", (): void => {
  assert.throws(() => advanceHumanBoneFan([0, 0, 0], [], 1), /resultant/u);
  assert.throws(() => advanceHumanBoneFan([0, 0, 0], [
    [[0, 0, 0], [1, 0, 0]], [[5, 0, 0], [1, 0, 0]],
  ], 1), /resultant/u);
  assert.throws(() => advanceHumanBoneFan([0, 0, 0], [
    [[0, 0, 0], [0, 0, 0]],
  ], 1), /endpoints/u);
  assert.throws(() => advanceHumanBoneFan([Number.MAX_VALUE, 0, 0], [
    [[0, 0, 0], [1, 0, 0]],
  ], Number.MAX_VALUE), /finite/u);
});
