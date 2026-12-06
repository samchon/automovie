import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { evaluate } from "./evaluate";
import { point } from "./point";

test("starts at (a, 0), ends at (0, b) and keeps the ellipse's points on it", (): void => {
  const w: number = Math.SQRT1_2;
  assert.deepEqual(point(NUMBER, 3, 2, w, 0), [3, 0]);
  assert.deepEqual(point(NUMBER, 3, 2, w, 1), [0, 2]);
  for (const t of [0.05, 0.3, 0.5, 0.77, 0.99]) {
    const [x, y] = point(NUMBER, 3, 2, w, t);
    assert.ok(Math.abs((x * x) / 9 + (y * y) / 4 - 1) < 1e-15, `t ${t}`);
    // The point is the same arithmetic as the full evaluation's point.
    assert.deepEqual([x, y], evaluate(NUMBER, 3, 2, w, t).point);
  }
});
