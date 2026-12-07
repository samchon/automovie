import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { publishedQuadrupedBarrel } from "./publishedQuadrupedBarrel";

describe("publishedQuadrupedBarrel", (): void => {
  const part = { section: { halfWidth: 0.3, halfDepth: 0.35 }, length: 1 };
  const barrel = { trunk: part, hindquarters: part };

  test("names the barrel's own parts", (): void => {
    assert.equal(publishedQuadrupedBarrel(barrel, "trunk"), true);
    assert.equal(publishedQuadrupedBarrel(barrel, "hindquarters"), true);
  });

  test("refuses other parts and inherited keys", (): void => {
    for (const id of ["neck", "head", "toString", "constructor", "__proto__"])
      assert.equal(publishedQuadrupedBarrel(barrel, id), false, id);
  });
});
