import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { draw } from "./draw";

describe("draw", () => {
  test("gives the mean itself with no spread", () => {
    assert.equal(draw("s", "band", 3, "morale", { mean: 0.35, spread: 0 }), 0.35);
  });

  test("repeats a member's draw and keeps it independent of other members and names", () => {
    const d = { mean: 0.5, spread: 0.2 };
    assert.equal(draw("s", "band", 2, "morale", d), draw("s", "band", 2, "morale", d));
    const values: number[] = [
      draw("s", "band", 2, "morale", d),
      draw("s", "band", 3, "morale", d),
      draw("s", "band", 2, "fatigue", d),
      draw("t", "band", 2, "morale", d),
    ];
    assert.equal(new Set(values).size, values.length);
  });

  test("clips to [0, 1] and keeps a uniform draw within sqrt(3) spreads of the mean", () => {
    for (let index: number = 0; index < 40; ++index) {
      const wide: number = draw("s", "band", index, "discipline", { mean: 0.9, spread: 2 });
      assert.ok(0 <= wide && wide <= 1, `${wide}`);
      const uniform: number = draw("s", "band", index, "fatigue", { mean: 0.5, spread: 0.1, shape: "uniform" });
      assert.ok(Math.abs(uniform - 0.5) <= Math.sqrt(3) * 0.1 + 1e-12, `${uniform}`);
    }
  });

  test("throws for a mean outside [0, 1] or a negative spread", () => {
    assert.throws(() => draw("s", "band", 0, "morale", { mean: 1.1, spread: 0 }), Error);
    assert.throws(() => draw("s", "band", 0, "morale", { mean: -0.1, spread: 0 }), Error);
    assert.throws(() => draw("s", "band", 0, "morale", { mean: 0.5, spread: -0.01 }), Error);
  });
});
