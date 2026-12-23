import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { directionLength } from "./directionLength";

describe("directionLength", (): void => {
  test("returns the norm of a direction in any unit", (): void => {
    assert.equal(directionLength({ x: 3, y: -4, z: 0 }), 5);
    assert.equal(directionLength({ x: -2e-12, y: 0, z: 0 }), 2e-12);
    assert.equal(directionLength({ x: 0, y: 3e-200, z: 4e-200 }), Math.hypot(3e-200, 4e-200));
  });

  test("refuses a vector that lost its digits and the zero vector", (): void => {
    assert.equal(directionLength({ x: 1e-310, y: 0, z: 0 }), null);
    assert.equal(directionLength({ x: 0, y: 0, z: 0 }), null);
  });

  test("keeps an extreme but representable norm", (): void => {
    // |(1e200, 1e200, 0)| = √2 · 1e200, whose squares alone would overflow.
    assert.equal(
      directionLength({ x: 1e200, y: 1e200, z: 0 }),
      Math.hypot(1e200, 1e200, 0),
    );
  });

  test("refuses a norm beyond binary64", (): void => {
    assert.equal(
      directionLength({ x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }),
      null,
    );
  });
});
