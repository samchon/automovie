import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { horizontal } from "./horizontal";

void test("reads the level plane at each world height", (): void => {
  assert.deepEqual(horizontal().at(3), { origin: [0, 3, 0], u: [1, 0, 0], v: [0, 0, 1] });
  assert.deepEqual(horizontal().jet!(3)!.first.origin, [0, 1, 0]);
});
