import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heightfieldNormal } from "./heightfieldNormal";

describe("heightfieldNormal", () => {
  test("reads the normal of a cell's bilinear slopes", () => {
    // Corners 0, 3, 0, 3 over 4 m: rises 3 m per 4 m in x, flat in z.
    assert.deepEqual(heightfieldNormal([0, 3, 0, 3], 0.5, 0.5, 4, 4), { x: -0.6, y: 0.8, z: 0 });
  });

  test("reads a zero-width axis as flat", () => {
    assert.deepEqual(heightfieldNormal([0, 3, 0, 3], 0.5, 0.5, 0, 4), { x: 0, y: 1, z: 0 });
  });

  test("tilts toward the horizontal where the slope quotient overflows", () => {
    const max: number = Number.MAX_VALUE;
    const normal = heightfieldNormal([-max, max, -max, max], 0.5, 0.5, 2 ** -10, 1)!;
    assert.equal(normal.x, -1);
    assert.equal(normal.z, 0);
    assert.ok(normal.y > 0 && normal.y < 1e-300);
  });
});
