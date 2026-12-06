import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { unit } from "./unit";

void test("normalizes an axis and returns a vanishing axis unchanged", (): void => {
  assert.deepEqual(unit({ x: 3, y: 0, z: 4 }), { x: 0.6, y: 0, z: 0.8 });
  const tiny = { x: 1e-13, y: 0, z: 0 };
  assert.strictEqual(unit(tiny), tiny);
});
