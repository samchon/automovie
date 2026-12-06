import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanRegripShape } from "./prepareHumanRegripShape";

test("follows the minimum-jerk share and holds its ends outside [0, 1]", () => {
  const shape = prepareHumanRegripShape();
  // 10u^3 - 15u^4 + 6u^5 (Flash and Hogan 1985).
  for (const u of [0.1, 0.25, 0.5, 0.75, 0.9])
    assert.ok(Math.abs(shape(u) - u * u * u * (10 - 15 * u + 6 * u * u)) < 1e-15);
  assert.equal(shape(0), 0);
  assert.equal(shape(1), 1);
  assert.equal(shape(-0.5), 0);
  assert.equal(shape(1.5), 1);
  // Symmetric about the midpoint.
  assert.ok(Math.abs(shape(0.3) + shape(0.7) - 1) < 1e-15);
});
