import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sinusoidRoots } from "./sinusoidRoots";

const COSINE: IAutoMovieSwivelArcs.ISinusoid = { a: 0, b: 1, c: 0 };

describe("sinusoidRoots", () => {
  test("finds the two zeros of cos s, a double root at tangency, and none beyond", () => {
    assert.deepEqual(sinusoidRoots(COSINE), [270, 90]);
    // 1 + cos s touches zero only at 180.
    assert.deepEqual(sinusoidRoots({ ...COSINE, a: 1 }), [180]);
    assert.deepEqual(sinusoidRoots({ ...COSINE, a: 2 }), []);
  });

  test("has no roots for a constant wave", () => {
    assert.deepEqual(sinusoidRoots({ a: 0, b: 0, c: 0 }), []);
  });
});
