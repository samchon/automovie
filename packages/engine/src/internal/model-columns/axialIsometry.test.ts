import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { axialIsometry } from "./axialIsometry";
import { isAxial } from "./isAxial";

describe("isAxial", (): void => {
  test("only a value with neither x nor z stays on the vertical", (): void => {
    assert.deepEqual(
      [
        { x: 0, z: 0 },
        { x: 0.1, z: 0 },
        { x: 0, z: -0.1 },
      ].map(isAxial),
      [true, false, false],
    );
  });
});

describe("axialIsometry", (): void => {
  test("the identity and a half turn about the vertical keep horizontal lengths", (): void => {
    assert.equal(axialIsometry({ x: 0, y: 0, z: 0, w: 1 }), true);
    assert.equal(axialIsometry({ x: 0, y: 1, z: 0, w: 0 }), true);
  });

  test("a turn out of the vertical is refused", (): void => {
    assert.equal(axialIsometry({ x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 }), false);
  });

  test("a yaw whose binary64 norm misses one is omitted, as documented", (): void => {
    // 2 · (√½)² = 1.0000000000000002 in binary64.
    assert.equal(axialIsometry({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }), false);
  });

  test("a scaled yaw changes horizontal lengths", (): void => {
    assert.equal(axialIsometry({ x: 0, y: 0.6, z: 0, w: 0.9 }), false);
  });
});
