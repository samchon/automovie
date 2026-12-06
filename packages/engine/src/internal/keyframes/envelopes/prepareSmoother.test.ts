import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSmoother } from "./prepareSmoother";

describe("prepareSmoother", () => {
  test("clamps its input and reads the minimum-jerk quintic, 53/512 at a quarter", () => {
    const smoother = prepareSmoother();
    assert.deepEqual([-1, 0.25, 2].map(smoother), [0, 53 / 512, 1]);
    for (const x of [-Infinity, -Number.EPSILON, -0, 0, Number.EPSILON, 0.5, 1 - Number.EPSILON, 1, 1 + Number.EPSILON, Infinity]) {
      const u: number = Math.min(1, Math.max(0, x));
      assert.equal(smoother(x), u * u * u * (u * (6 * u - 15) + 10), `quintic at ${x}`);
    }
    assert.ok(smoother(Number.EPSILON) > 0);
    assert.ok(Math.abs(smoother(1 - Number.EPSILON) - 1) <= 8 * Number.EPSILON);
  });
});
