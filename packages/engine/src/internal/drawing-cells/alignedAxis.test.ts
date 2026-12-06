import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { alignedAxis } from "./alignedAxis";

void test("names the one world axis a normal faces along", (): void => {
  assert.equal(alignedAxis({ x: 0, y: -1, z: 0 }), "y");
  assert.equal(alignedAxis({ x: 1e-10, y: 0, z: 2 }), "z");
});

void test("answers null for an oblique normal or none", (): void => {
  assert.equal(alignedAxis({ x: Math.SQRT1_2, y: 0, z: Math.SQRT1_2 }), null);
  assert.equal(alignedAxis({ x: 0, y: 0, z: 0 }), null);
});
