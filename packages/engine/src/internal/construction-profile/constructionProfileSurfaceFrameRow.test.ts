import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionProfileSurfaceFrameRow } from "./constructionProfileSurfaceFrameRow";

describe("constructionProfileSurfaceFrameRow", () => {
  test("lays out the origin, then u, then v", () => {
    assert.deepEqual(constructionProfileSurfaceFrameRow({ origin: [1, 2, 3], u: [4, 5, 6], v: [7, 8, 9] }), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
