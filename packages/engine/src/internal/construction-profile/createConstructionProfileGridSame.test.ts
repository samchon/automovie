import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionProfileGridSame } from "./createConstructionProfileGridSame";

describe("createConstructionProfileGridSame", () => {
  test("accepts readings within 32 ulps of scale", () => {
    // Near zero the scale is 1: 32 * 2^-52 = 2^-47.
    createConstructionProfileGridSame([0, 1000, -1], [2 ** -47, 1000 * (1 + 2 ** -48), -1], "differs");
  });

  test("refuses the first reading past the budget with the given message", () => {
    assert.throws(() => createConstructionProfileGridSame([0, 0, 0], [0, 2 ** -46, 0], "boundary differs"), /boundary differs/);
    assert.throws(() => createConstructionProfileGridSame([1000, 0, 0], [1000 * (1 + 2 ** -45), 0, 0], "far"), /far/);
  });
});
