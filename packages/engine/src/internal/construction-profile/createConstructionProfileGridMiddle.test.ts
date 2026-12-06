import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileGridMiddle } from "./createConstructionProfileGridMiddle";

describe("createConstructionProfileGridMiddle", () => {
  test("reads the midpoint of an interval", () => {
    assert.equal(createConstructionProfileGridMiddle(1, 3), 2);
    assert.equal(createConstructionProfileGridMiddle(-1, 0), -0.5);
  });

  test("refuses an interval with no representable interior point", () => {
    // 1 and its successor 1 + 2^-52 are adjacent binary64 values.
    assert.throws(() => createConstructionProfileGridMiddle(1, 1 + Number.EPSILON), /no representable interior subdivision/);
    assert.throws(() => createConstructionProfileGridMiddle(2, 2), /no representable interior subdivision/);
  });
});
