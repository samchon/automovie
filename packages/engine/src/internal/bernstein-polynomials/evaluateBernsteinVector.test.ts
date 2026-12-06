import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { evaluateBernsteinVector } from "./evaluateBernsteinVector";

describe("evaluateBernsteinVector", () => {
  test("evaluates each coordinate of a quadratic", () => {
    // x = 2t, y = 4t(1 - t): at t = 1/2, (1, 1, 0).
    assert.deepEqual(
      evaluateBernsteinVector([[0, 0, 0], [1, 2, 0], [2, 0, 0]], 0.5),
      [1, 1, 0],
    );
  });

  test("copies an end coefficient instead of aliasing it", () => {
    const c: AutoMovieVector3Tuple[] = [[1, 2, 3], [4, 5, 6]];
    const start: AutoMovieVector3Tuple = evaluateBernsteinVector(c, 0);
    assert.deepEqual(start, [1, 2, 3]);
    assert.notEqual(start, c[0]);
    assert.deepEqual(evaluateBernsteinVector(c, 1), [4, 5, 6]);
  });
});
