import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { binomialCoefficient } from "./binomialCoefficient";

describe("binomialCoefficient", () => {
  test("matches Pascal's triangle", () => {
    assert.equal(binomialCoefficient(5, 2), 10);
    assert.equal(binomialCoefficient(10, 3), 120);
    assert.equal(binomialCoefficient(6, 6), 1);
  });

  test("returns one for an empty choice", () => {
    assert.equal(binomialCoefficient(7, 0), 1);
  });
});
