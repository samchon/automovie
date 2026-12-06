import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { half } from "./half";

test("solves ratio (s^2 + 2wts) = 2wts + t^2 for the first-half parameter", (): void => {
  assert.equal(half(0, 0.7), 0);
  assert.equal(half(1, 0.7), 0.5);
  for (const w of [0.2, Math.SQRT1_2, 1, 4])
    for (const ratio of [1e-12, 0.01, 0.3, 0.9]) {
      const t: number = half(ratio, w);
      const s: number = 1 - t;
      assert.ok(t > 0 && t < 0.5, `${ratio} ${w}`);
      const residual: number = ratio * (s * s + 2 * w * t * s) - (2 * w * t * s + t * t);
      assert.ok(Math.abs(residual) < 1e-15, `${ratio} ${w}: ${residual}`);
    }
});
