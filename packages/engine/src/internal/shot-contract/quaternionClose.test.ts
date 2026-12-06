import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { quaternionClose } from "./quaternionClose";

const h: number = Math.SQRT1_2;

describe("quaternionClose", (): void => {
  test("treats q and −q as the same rotation", (): void => {
    assert.equal(quaternionClose({ x: 0, y: h, z: 0, w: h }, { x: -0, y: -h, z: -0, w: -h }), true);
  });

  test("refuses a different rotation", (): void => {
    // |dot| = cos(45°) ≈ 0.707.
    assert.equal(quaternionClose({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: h, z: 0, w: h }), false);
  });

  test("admits a dot within 1e-9 of one and refuses one beyond", (): void => {
    const angle: number = 1e-5;
    // 1 − cos(angle / 2) ≈ angle² / 8 = 1.25e−11, inside the tolerance.
    assert.equal(quaternionClose({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: Math.sin(angle / 2), z: 0, w: Math.cos(angle / 2) }), true);
    const wide: number = 1e-3;
    // 1.25e−7, outside it.
    assert.equal(quaternionClose({ x: 0, y: 0, z: 0, w: 1 }, { x: 0, y: Math.sin(wide / 2), z: 0, w: Math.cos(wide / 2) }), false);
  });
});
