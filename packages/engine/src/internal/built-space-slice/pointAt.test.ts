import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointAt } from "./pointAt";

test("walks the line's unit direction and lifts to the cut height", () => {
  const point = pointAt(
    { a: 0.8, b: -0.6, e: 0, x0: 1, z0: 2, dx: 0.6, dz: 0.8 },
    5,
    3,
  );
  assert.ok(Math.abs(point.x - 4) <= 1e-12);
  assert.equal(point.y, 3);
  assert.ok(Math.abs(point.z - 6) <= 1e-12);
});
