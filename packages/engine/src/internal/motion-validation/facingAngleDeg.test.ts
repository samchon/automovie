import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { facingAngleDeg } from "./facingAngleDeg";

describe("facingAngleDeg", (): void => {
  test("reads the unsigned angle between facings in degrees, independent of length", (): void => {
    assert.equal(facingAngleDeg({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: 5 }), 0);
    assert.ok(Math.abs(facingAngleDeg({ x: 0, y: 0, z: 1 }, { x: 2, y: 0, z: 0 }) - 90) < 1e-12);
    assert.ok(Math.abs(facingAngleDeg({ x: 0, y: 0, z: 1 }, { x: 0, y: 0, z: -1 }) - 180) < 1e-12);
    assert.ok(Math.abs(facingAngleDeg({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 1 }) - 45) < 1e-12);
  });

  test("a zero facing normalizes to zero and reads as a right angle", (): void => {
    assert.equal(facingAngleDeg({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }), 90);
  });
});
