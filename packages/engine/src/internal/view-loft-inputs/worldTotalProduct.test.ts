import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { worldTotalProduct } from "./worldTotalProduct";

describe("worldTotalProduct", () => {
  test("returns the rounded binary64 product, signed zero included", () => {
    assert.equal(worldTotalProduct(3, 7), 21);
    assert.ok(Object.is(worldTotalProduct(-0, 5), -0));
  });

  test("refuses a product that overflows either way", () => {
    assert.throws(() => worldTotalProduct(Number.MAX_VALUE, 2), /overflows binary64/);
    assert.throws(() => worldTotalProduct(Number.MAX_VALUE, -2), /overflows binary64/);
  });
});
