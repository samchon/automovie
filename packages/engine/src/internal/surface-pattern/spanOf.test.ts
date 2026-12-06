import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { spanOf } from "./spanOf";

void test("returns the extent of the outline on both face axes", (): void => {
  assert.deepEqual(spanOf([{ u: 1, v: -1 }, { u: -2, v: 3 }, { u: 4, v: 0 }]), {
    minU: -2, maxU: 4, minV: -1, maxV: 3,
  });
});
