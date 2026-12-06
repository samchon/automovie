import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { circleCrossings } from "./circleCrossings";

test("returns an edge's two crossings in parameter order", () => {
  // |(-2 + 4t, 0)| = 1 at t = 1/4 and 3/4.
  assert.deepEqual(circleCrossings({ x: 0, y: 0 }, 1, [{ x: -2, y: 0 }, { x: 2, y: 0 }]), [
    { x: -1, y: 0 },
    { x: 1, y: 0 },
  ]);
});

test("reports a tangent edge's double root twice", () => {
  assert.deepEqual(circleCrossings({ x: 0, y: 0 }, 1, [{ x: -2, y: 1 }, { x: 2, y: 1 }]), [
    { x: 0, y: 1 },
    { x: 0, y: 1 },
  ]);
});

test("keeps only roots on the edge and visits every closing edge", () => {
  // Only the base y = -0.5 is nearer the centre than 1; the slanted edges lie
  // about 1.95 from it.
  const triangle = [{ x: -3, y: -0.5 }, { x: 3, y: -0.5 }, { x: 0, y: 3 }];
  const crossings = circleCrossings({ x: 0, y: 0 }, 1, triangle);
  assert.equal(crossings.length, 2);
  for (const c of crossings) assert.ok(Math.abs(Math.hypot(c.x, c.y) - 1) < 1e-12);
  assert.deepEqual(circleCrossings({ x: 0, y: 0 }, 1, [{ x: 0.5, y: 0 }, { x: 0.6, y: 0 }]), []);
});

test("returns nothing for a zero radius or a circle missing every edge", () => {
  const segment = [{ x: 5, y: 0 }, { x: 6, y: 0 }];
  assert.deepEqual(circleCrossings({ x: 0, y: 0 }, 0, segment), []);
  assert.deepEqual(circleCrossings({ x: 0, y: 0 }, 1, segment), []);
});
