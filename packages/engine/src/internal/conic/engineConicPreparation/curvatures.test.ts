import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "./curvatures";

// The rational quadratic end curvature at (a, 0) toward (0, b): a / (2 w^2 b^2), w = r / (1 - r).
const own = (a: number, b: number, r: number): number => a / (2 * (r / (1 - r)) ** 2 * b * b);

test("reads the ellipse guide curvature a / b^2 on both sides", (): void => {
  const E: number = Math.SQRT2 - 1;
  const value = curvatures(NUMBER, [3, 2, 3, 2], [E, E, E, E]);
  for (const [i, expected] of [3 / 4, 2 / 9, 3 / 4, 2 / 9].entries())
    assert.ok(Math.abs(value[i]! - expected) < 1e-14, `${i}: ${value[i]}`);
});

test("keeps the smaller of the two neighbouring quarter curvatures", (): void => {
  const extents: number[] = [3, 2, 4, 1];
  const shoulders: number[] = [0.2, 0.4, 0.6, 0.3];
  const value = curvatures(NUMBER, extents, shoulders);
  for (let g: number = 0; g < 4; g++) {
    const before: number = own(extents[g]!, extents[(g + 3) % 4]!, shoulders[(g + 3) % 4]!);
    const after: number = own(extents[g]!, extents[(g + 1) % 4]!, shoulders[g]!);
    assert.ok(Math.abs(value[g]! / Math.min(before, after) - 1) < 1e-14, `${g}`);
  }
});
