import { assert, describe, test } from "../../../../../test/src/support/unit";

import { constructionProfileSurfaceScale } from "./constructionProfileSurfaceScale";

describe("constructionProfileSurfaceScale", () => {
  test("scales both components", () => {
    assert.deepEqual(constructionProfileSurfaceScale([0.25, -3], 1000), [250, -3000]);
  });
});
