import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvature } from "./curvature";

test("reads the endpoint curvature a / (2 w^2 b^2)", (): void => {
  const ellipse: number = Math.SQRT2 - 1;
  // The ellipse x^2/a^2 + y^2/b^2 = 1 has curvature a / b^2 at (a, 0); a circle 1 / R.
  assert.ok(Math.abs(curvature(NUMBER, 3, 2, ellipse) - 3 / 4) < 1e-15);
  assert.ok(Math.abs(curvature(NUMBER, 2, 2, ellipse) - 1 / 2) < 1e-15);
  // Weight 1 (shoulder 0.5) halves the ellipse value.
  assert.equal(curvature(NUMBER, 2, 3, 0.5), 2 / 18);
});
