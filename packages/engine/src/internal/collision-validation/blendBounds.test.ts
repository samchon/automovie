import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendBounds } from "./blendBounds";

describe("blendBounds", (): void => {
  test("returns either interval unchanged at the ends", (): void => {
    const a = { low: 1, high: 2 };
    const b = { low: 5, high: 9 };
    assert.equal(blendBounds(a, b, 0), a);
    assert.equal(blendBounds(a, b, 1), b);
  });

  test("encloses every affine blend of the endpoint intervals", (): void => {
    const a = { low: 0.1, high: 0.3 };
    const b = { low: -0.7, high: 0.2 };
    for (const at of [0.1, 1 / 3, 0.5, 0.9]) {
      const out = blendBounds(a, b, at);
      for (const x of [a.low, a.high])
        for (const y of [b.low, b.high]) {
          const value: number = x * (1 - at) + y * at;
          assert.ok(out.low <= value && value <= out.high, `${at}: ${value}`);
        }
      assert.ok(out.low <= out.high);
    }
  });

  test("stays tight around a degenerate interval", (): void => {
    const out = blendBounds({ low: 2, high: 2 }, { low: 6, high: 6 }, 0.25);
    assert.ok(out.low <= 3 && 3 <= out.high);
    assert.ok(out.high - out.low < 1e-14);
  });
});
