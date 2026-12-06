import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareInverseTensor } from "./prepareInverseTensor";

describe("prepareInverseTensor", (): void => {
  test("divides by each principal moment in an unrotated frame", (): void => {
    const inverse = prepareInverseTensor({
      moments: { x: 2, y: 4, z: 8 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    });
    assert.deepEqual(inverse({ x: 2, y: 4, z: 8 }), { x: 1, y: 1, z: 1 });
  });

  test("applies R D^-1 R^T for a rotated frame", (): void => {
    // R = Rz(90 deg): R^T e_x = -e_y, D^-1 scales it by 1/4, and R turns -e_y/4 into e_x/4.
    const inverse = prepareInverseTensor({
      moments: { x: 2, y: 4, z: 8 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    });
    const v = inverse({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(v.x - 0.25) < 1e-15 && Math.abs(v.y) < 1e-15 && Math.abs(v.z) < 1e-15);
    const w = inverse({ x: 0, y: 0, z: 4 });
    assert.ok(Math.abs(w.x) < 1e-15 && Math.abs(w.y) < 1e-15 && Math.abs(w.z - 0.5) < 1e-15);
  });
});
