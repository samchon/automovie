import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { projectUnitDirection } from "./projectUnitDirection";

void test("drops the tangent component and normalises the rest", (): void => {
  const projected = projectUnitDirection([3, 4, 0], [0, 1, 0]);
  assert.ok(Math.abs(projected[0] - 1) < 1e-15 && Math.abs(projected[1]) < 1e-15 && Math.abs(projected[2]) < 1e-15);
});
