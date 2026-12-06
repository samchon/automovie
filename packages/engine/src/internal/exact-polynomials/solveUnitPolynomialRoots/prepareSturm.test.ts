import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { ISturm } from "./ISturm";
import { prepareSturm } from "./prepareSturm";

describe("prepareSturm", () => {
  test("counts x^2 - 1's sign variations at points", () => {
    // Signs at 0: (-1, 0, +) give one variation; at 2: (+, +, +) none.
    const { at }: ISturm = prepareSturm([-1n, 0n, 1n]);
    assert.deepEqual(at({ numerator: 0n, denominator: 1n }), {
      root: false,
      variations: 1,
    });
    assert.deepEqual(at({ numerator: 2n, denominator: 1n }), {
      root: false,
      variations: 0,
    });
    assert.deepEqual(at({ numerator: 1n, denominator: 1n }).root, true);
  });

  test("replaces a repeated root's polynomial by its square-free part", () => {
    // (x - 1)^2 reduces to 2(x - 1): one distinct root between 0 and 2.
    const { squareFree, at }: ISturm = prepareSturm([1n, -2n, 1n]);
    assert.deepEqual(squareFree, [-2n, 2n]);
    assert.deepEqual(at({ numerator: 0n, denominator: 1n }), {
      root: false,
      variations: 1,
    });
    assert.deepEqual(at({ numerator: 1n, denominator: 1n }), {
      root: true,
      variations: 0,
    });
  });
});
