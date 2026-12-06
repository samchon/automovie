import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionPortBandScale } from "./constructionPortBandScale";

describe("constructionPortBandScale", () => {
  test("scales every component", () => {
    assert.deepEqual(constructionPortBandScale([1, -2, 0.5], 4), [4, -8, 2]);
  });

  test("keeps the sign of zero components", () => {
    assert.deepEqual(constructionPortBandScale([0, 3, 0], -1), [-0, -3, -0]);
  });
});
