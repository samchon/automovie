import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamHermite } from "./humanSeamHermite";

describe("humanSeamHermite", () => {
  test("meets both ends and reproduces a cubic from its end values and slopes", () => {
    // p(u) = u^3 - u: p(0) = 0, p'(0) = -1, p(1) = 0, p'(1) = 2; q(u) = 2u + 1.
    for (const u of [0, 0.2, 0.5, 0.9, 1]) {
      const [p, q] = humanSeamHermite([0, 1], [-1, 2], [0, 3], [2, 2], u);
      assert.ok(Math.abs(p! - (u ** 3 - u)) < 1e-15);
      assert.ok(Math.abs(q! - (2 * u + 1)) < 1e-15);
    }
  });
});
