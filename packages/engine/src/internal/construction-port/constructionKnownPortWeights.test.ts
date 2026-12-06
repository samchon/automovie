import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortWeights } from "./constructionKnownPortWeights";

describe("constructionKnownPortWeights", () => {
  test("is the endpoint-flat quintic 10v^3 - 15v^4 + 6v^5 with its two derivatives", () => {
    assert.deepEqual(constructionKnownPortWeights(0), [0, 0, 0]);
    assert.deepEqual(constructionKnownPortWeights(1), [1, 0, -0]);
    assert.deepEqual(constructionKnownPortWeights(0.5), [0.5, 1.875, 0]);
    // 60 v (1 - v)(1 - 2v) at v = 1/4 is 60 * 3/32 = 5.625.
    assert.equal(constructionKnownPortWeights(0.25)[2], 5.625);
  });

  test("is antisymmetric about one half", () => {
    for (const v of [0.125, 0.25, 0.375]) {
      const [w, d1, d2] = constructionKnownPortWeights(v);
      const [m, e1, e2] = constructionKnownPortWeights(1 - v);
      assert.ok(Math.abs(w + m - 1) <= 4 * Number.EPSILON);
      assert.ok(Math.abs(d1 - e1) <= 4 * Number.EPSILON);
      assert.ok(Math.abs(d2 + e2) <= 16 * Number.EPSILON);
    }
  });
});
