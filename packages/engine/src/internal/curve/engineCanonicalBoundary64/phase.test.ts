import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { phase } from "./phase";

describe("phase", () => {
  test("addresses the exact affine combination", () => {
    assert.deepStrictEqual(phase(0, 1, 0.5), { value: 0.5, key: "d:1p-1" });
    // 1 + 0.25 (0 - 1) = 3/4.
    assert.deepStrictEqual(phase(1, 0, 0.25), { value: 0.75, key: "d:3p-2" });
  });
  test("keeps endpoint values, including signed zero", () => {
    const zero = phase(-0, 1, 0);
    assert.equal(zero.value, -0);
    assert.equal(zero.key, "d:0p0");
    assert.deepStrictEqual(phase(0.25, 0.75, 1), { value: 0.75, key: "d:3p-2" });
  });
  test("keeps an exact key below the smallest subnormal", () => {
    assert.deepStrictEqual(phase(0, Number.MIN_VALUE, 0.5), {
      value: 0,
      key: "d:1p-1075",
    });
  });
  test("keeps a distinct key when the interior view rounds onto an endpoint", () => {
    // 1 + 2^-60 (1/2 - 1) = 1 - 2^-61 rounds to 1.
    assert.deepStrictEqual(phase(1, 0.5, 2 ** -60), {
      value: 1,
      key: `d:${((1n << 61n) - 1n).toString(16)}p-61`,
    });
  });
  test("refuses fractions and endpoints outside the unit interval", () => {
    assert.throws(() => phase(0, 1, 1.5), /\[0,1\]/);
    assert.throws(() => phase(-1, 1, 0.5), /\[0,1\]/);
    assert.throws(() => phase(0, 2, 0.5), /\[0,1\]/);
    assert.throws(() => phase(0.5, 0.5, 0.5), /must differ/);
  });
});
