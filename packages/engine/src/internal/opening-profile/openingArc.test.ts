import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { openingArc } from "./openingArc";

void test("reads a unit bulge as a half circle about the chord midpoint", (): void => {
  const arc = openingArc({ x: 0, y: 0 }, { x: 2, y: 0 }, 1)!;
  assert.deepEqual(arc.center, { x: 1, y: 0 });
  assert.ok(Math.abs(arc.radius - 1) <= 1e-15);
  assert.ok(Math.abs(arc.start - Math.PI) <= 1e-15);
  assert.ok(Math.abs(arc.sweep + Math.PI) <= 1e-15);
});

void test("reads a negligible bulge or chord as a straight edge", (): void => {
  assert.equal(openingArc({ x: 0, y: 0 }, { x: 2, y: 0 }, 0), null);
  assert.equal(openingArc({ x: 1, y: 1 }, { x: 1, y: 1 }, 1), null);
});
