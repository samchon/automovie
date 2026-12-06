import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { curvature } from "./curvature";

const E: number = Math.SQRT2 - 1;

test("reads the ellipse's a / b^2 and the circle's 1 / R at the first end", (): void => {
  assert.ok(Math.abs(curvature(3, 2, E) - 0.75) < 1e-15);
  assert.ok(Math.abs(curvature(5, 5, E) - 0.2) < 1e-15);
  assert.equal(curvature(2, 3, 0.5), 2 / 18);
});
