import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { fillSpan } from "./fillSpan";

void test("measures the extent of corners along one axis", (): void => {
  const corners = [
    { x: -0.5, y: 0, z: 2 },
    { x: 0.5, y: 2.25, z: 2 },
    { x: 0, y: 1, z: 2 },
  ];
  assert.equal(fillSpan(corners, "x"), 1);
  assert.equal(fillSpan(corners, "y"), 2.25);
  assert.equal(fillSpan(corners, "z"), 0);
});
