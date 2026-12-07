import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { wrapEquineSwimStroke } from "./wrapEquineSwimStroke";

describe("wrapEquineSwimStroke", (): void => {
  test("keeps the fraction of a cycle in [0, 1)", (): void => {
    assert.equal(wrapEquineSwimStroke(0.25), 0.25);
    assert.equal(wrapEquineSwimStroke(2.75), 0.75);
    assert.equal(wrapEquineSwimStroke(-0.25), 0.75);
  });

  test("maps whole cycles to zero", (): void => {
    assert.equal(wrapEquineSwimStroke(0), 0);
    assert.equal(wrapEquineSwimStroke(3), 0);
    assert.equal(wrapEquineSwimStroke(-1), 0);
  });
});
