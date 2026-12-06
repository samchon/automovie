import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fitsBinary64Product } from "./fitsBinary64Product";

describe("fitsBinary64Product", () => {
  test("admits a product up to the largest finite value", () => {
    assert.equal(fitsBinary64Product(Number.MAX_VALUE, 1), true);
    assert.equal(fitsBinary64Product(1e154, 1e154), true);
    assert.equal(fitsBinary64Product(-3, 4), true);
  });

  test("refuses a product that would overflow", () => {
    assert.equal(fitsBinary64Product(Number.MAX_VALUE, 2), false);
    assert.equal(fitsBinary64Product(-1e200, 1e200), false);
  });

  test("admits any factor against zero", () => {
    assert.equal(fitsBinary64Product(Number.MAX_VALUE, 0), true);
  });
});
