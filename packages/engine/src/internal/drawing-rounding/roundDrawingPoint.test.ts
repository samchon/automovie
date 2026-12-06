import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { roundDrawingPoint } from "./roundDrawingPoint";

void test("rounds each page coordinate and clears negative zero", (): void => {
  const point = roundDrawingPoint({ x: 0.1234567, y: -1e-9 });
  assert.equal(point.x, 0.123457);
  assert.ok(Object.is(point.y, 0));
});
