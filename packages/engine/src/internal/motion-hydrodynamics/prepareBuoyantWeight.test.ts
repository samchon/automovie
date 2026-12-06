import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { prepareBuoyantWeight } from "./prepareBuoyantWeight";

describe("prepareBuoyantWeight", () => {
  // log₂ of a weight carried as one number or as a coefficient and its binary scale.
  const log2 = (weight: number | [number, number]): number =>
    typeof weight === "number" ? Math.log2(Math.abs(weight)) : Math.log2(Math.abs(weight[0])) + Math.log2(weight[1]);

  test("returns ρVg when every partial product is normal", () => {
    assert.equal(prepareBuoyantWeight(1000, 0.002, 9.81), 1000 * 0.002 * 9.81);
  });

  test("recovers a normal weight whose mass is subnormal", () => {
    const weight = prepareBuoyantWeight(1e-160, 1e-160, 1e300);
    assert.equal(typeof weight, "number");
    assert.ok(nclose((weight as number) / 1e-20, 1, 1e-14));
  });

  test("carries an overflowing or underflowing weight with its binary scale", () => {
    const huge = prepareBuoyantWeight(1e200, 1e200, 9.81);
    assert.ok(Array.isArray(huge));
    assert.ok(nclose(log2(huge), Math.log2(9.81) + 400 * Math.log2(10), 1e-9));
    const tiny = prepareBuoyantWeight(1e-200, 1e-200, -9.81);
    assert.ok(Array.isArray(tiny) && tiny[0] < 0);
    assert.ok(nclose(log2(tiny), Math.log2(9.81) - 400 * Math.log2(10), 1e-9));
  });

  test("passes through zero gravity and infinite factors", () => {
    assert.equal(prepareBuoyantWeight(1e-200, 1e-200, 0), 0);
    assert.equal(prepareBuoyantWeight(Infinity, 1, 9.81), Infinity);
  });
});
