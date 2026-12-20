import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { fitsBinary64Product } from "./fitsBinary64Product";

describe("fitsBinary64Product", () => {
  test("refuses 1e155 squared and admits an infinite factor against zero", () => {
    assert.equal(fitsBinary64Product(1e155, 1e155), false);
    assert.equal(fitsBinary64Product(Infinity, 0), true);
  });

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
