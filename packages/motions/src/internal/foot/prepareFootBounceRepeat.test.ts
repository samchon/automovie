import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFootBounceRepeat } from "./prepareFootBounceRepeat";

test("repeats one beat's coefficients and origins once per beat over the given times", () => {
  const beat = { times: [0, 1], coefficients: [1, 2, 3], origins: [9] } as unknown as IAutoMovieMotionHumanPreparedCurve;
  const repeated = prepareFootBounceRepeat([0, 1, 2, 3], 3)(beat);
  assert.deepEqual(repeated.times, [0, 1, 2, 3]);
  assert.deepEqual(repeated.coefficients, [1, 2, 3, 1, 2, 3, 1, 2, 3]);
  assert.deepEqual(repeated.origins, [9, 9, 9]);
});

test("adds no origins to a curve without them", () => {
  const beat = { times: [0, 1], coefficients: [4] } as unknown as IAutoMovieMotionHumanPreparedCurve;
  const repeated = prepareFootBounceRepeat([0, 1, 2], 2)(beat);
  assert.deepEqual(repeated.coefficients, [4, 4]);
  assert.equal("origins" in repeated, false);
});
