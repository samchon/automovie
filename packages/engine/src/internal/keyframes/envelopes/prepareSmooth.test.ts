import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSmooth } from "./prepareSmooth";

describe("prepareSmooth", () => {
  test("clamps its input and reads 3u² - 2u³ inside, 5/32 at a quarter", () => {
    const smooth = prepareSmooth();
    assert.deepEqual([-1, 0.25, 2].map(smooth), [0, 5 / 32, 1]);
    for (const x of [-Infinity, -Number.EPSILON, -0, 0, Number.EPSILON, 0.5, 1 - Number.EPSILON, 1, 1 + Number.EPSILON, Infinity]) {
      const u: number = Math.min(1, Math.max(0, x));
      assert.equal(smooth(x), u * u * (3 - 2 * u), `cubic at ${x}`);
    }
    assert.ok(smooth(Number.EPSILON) > 0);
    assert.ok(Math.abs(smooth(1 - Number.EPSILON) - 1) <= 8 * Number.EPSILON);
  });
});
