import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionBoundaryCross } from "./constructionBoundaryCross";

describe("constructionBoundaryCross", () => {
  test("follows the right-hand rule", () => {
    assert.deepEqual(constructionBoundaryCross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
    assert.deepEqual(constructionBoundaryCross([2, 3, 4], [5, 6, 7]), [-3, 6, -3]);
  });
});
