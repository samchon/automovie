import type { IAutoMovieBinary64Dyadic } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { dyadicProduct } from "./dyadicProduct";

const value = ({ significand, exponent }: IAutoMovieBinary64Dyadic): number => Number(significand) * 2 ** exponent;

describe("dyadicProduct", () => {
  test("multiplies representable factors exactly", () => {
    assert.equal(value(dyadicProduct([3, 0.5, -4])), -6);
    assert.equal(value(dyadicProduct([])), 1);
  });

  test("keeps every bit of a product a double would round: 0.1 * 0.1", () => {
    const { significand, exponent }: IAutoMovieBinary64Dyadic = dyadicProduct([0.1, 0.1]);
    // 0.1 = 3602879701896397 / 2^55, so its square is 3602879701896397^2 / 2^110.
    const odd: bigint = 3602879701896397n * 3602879701896397n;
    let reduced: bigint = significand;
    let shift: number = exponent;
    while (reduced % 2n === 0n) {
      reduced /= 2n;
      shift += 1;
    }
    assert.equal(reduced, odd);
    assert.equal(shift, -110);
  });

  test("reaches below the least subnormal without underflow", () => {
    const { significand, exponent }: IAutoMovieBinary64Dyadic = dyadicProduct([2 ** -1074, 2 ** -1074]);
    let bits: number = 0;
    for (let s: bigint = significand; s > 1n; s /= 2n) ++bits;
    assert.equal(significand & (significand - 1n), 0n);
    assert.equal(exponent + bits, -2148);
  });
});
