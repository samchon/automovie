import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileGridInterleave } from "./createConstructionProfileGridInterleave";

describe("createConstructionProfileGridInterleave", () => {
  test("puts each midpoint between its marks and keeps the marks", () => {
    assert.deepEqual(createConstructionProfileGridInterleave([0, 1, 3]), [0, 0.5, 1, 2, 3]);
  });

  test("keeps a single mark alone", () => {
    assert.deepEqual(createConstructionProfileGridInterleave([4]), [4]);
  });

  test("refuses adjacent marks with nothing between them", () => {
    assert.throws(() => createConstructionProfileGridInterleave([0, 1, 1 + Number.EPSILON]), /no representable interior subdivision/);
  });
});
