import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { directionLength } from "./directionLength";

describe("directionLength", (): void => {
  test("returns the norm strictly beyond the 1e-12 minimum", (): void => {
    assert.equal(directionLength({ x: 3, y: -4, z: 0 }), 5);
    assert.equal(directionLength({ x: -2e-12, y: 0, z: 0 }), 2e-12);
  });

  test("refuses the minimum itself and the zero vector", (): void => {
    assert.equal(directionLength({ x: 1e-12, y: 0, z: 0 }), null);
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
