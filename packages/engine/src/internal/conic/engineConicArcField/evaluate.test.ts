import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { evaluate } from "./evaluate";

test("reads ellipse points with the unit counterclockwise tangent", (): void => {
  const [a, b] = [3, 2];
  for (const t of [0, 0.2, 0.5, 0.9, 1]) {
    const { point, tangent } = evaluate(NUMBER, a, b, Math.SQRT1_2, t);
    assert.ok(Math.abs((point[0] * point[0]) / (a * a) + (point[1] * point[1]) / (b * b) - 1) < 1e-15);
    assert.ok(Math.abs(Math.hypot(...tangent) - 1) < 1e-15);
    // The tangent is square to the gradient (x / a^2, y / b^2) and turns counterclockwise.
    assert.ok(Math.abs(tangent[0] * (point[0] / (a * a)) + tangent[1] * (point[1] / (b * b))) < 1e-15);
    assert.ok(point[0] * tangent[1] - point[1] * tangent[0] > 0);
  }
  assert.deepEqual(evaluate(NUMBER, a, b, Math.SQRT1_2, 0).tangent, [0, 1]);
});
