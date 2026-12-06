import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { LOG_REMAINDER_COEFFICIENTS } from "./LOG_REMAINDER_COEFFICIENTS";

describe("LOG_REMAINDER_COEFFICIENTS", () => {
  test("lists (-1)^k / k for k from 13 down to 2", () => {
    assert.deepEqual(
      LOG_REMAINDER_COEFFICIENTS,
      Array.from({ length: 12 }, (_, i) => (13 - i) % 2 === 0 ? 1 / (13 - i) : -1 / (13 - i)),
    );
  });

  test("evaluates by Horner's rule to the remainder x - log(1 + x) over x^2", () => {
    for (const x of [-0.01, 0.012, 0.015]) {
      const horner = LOG_REMAINDER_COEFFICIENTS.reduce((sum, coefficient) => sum * x + coefficient, 0);
      const want = (x - Math.log1p(x)) / (x * x);
      assert.ok(Math.abs(horner - want) <= 1e-13, `${x}: ${horner} vs ${want}`);
    }
  });
});
