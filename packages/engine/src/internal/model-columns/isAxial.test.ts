import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isAxial } from "./isAxial";

describe("isAxial", (): void => {
  test("accepts a turn about or a move along the vertical alone", (): void => {
    assert.equal(isAxial({ x: 0, z: 0 }), true);
    assert.equal(isAxial({ x: 0, y: 0.7, z: 0, w: 0.7 } as { x: number; z: number }), true);
    assert.equal(isAxial({ x: -0, z: 0 }), true);
  });

  test("rejects any horizontal component", (): void => {
    assert.equal(isAxial({ x: 1e-12, z: 0 }), false);
    assert.equal(isAxial({ x: 0, z: -0.5 }), false);
  });
});
