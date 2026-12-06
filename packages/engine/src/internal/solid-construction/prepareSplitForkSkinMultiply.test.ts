import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareSplitForkSkinMultiply } from "./prepareSplitForkSkinMultiply";

describe("prepareSplitForkSkinMultiply", () => {
  // Fields are 2-jets [f, f_u, f_v, f_uu, f_uv, f_vv].
  test("squares u into u^2", () => {
    assert.deepEqual(prepareSplitForkSkinMultiply([0, 1, 0, 0, 0, 0], [0, 1, 0, 0, 0, 0]), [0, 0, 0, 2, 0, 0]);
  });

  test("multiplies 1 + u by v into v + u v", () => {
    assert.deepEqual(prepareSplitForkSkinMultiply([1, 1, 0, 0, 0, 0], [0, 0, 1, 0, 0, 0]), [0, 0, 1, 0, 1, 0]);
  });

  test("applies the product rule to general jets", () => {
    // f = 2 + u + 3v^2 and g = 1 - 2u + u v + v^2 at the origin.
    // To second order f g = 2 - 3u - 2u^2 + 2 u v + 5 v^2.
    assert.deepEqual(prepareSplitForkSkinMultiply([2, 1, 0, 0, 0, 6], [1, -2, 0, 0, 1, 2]), [2, -3, 0, -4, 2, 10]);
  });
});
