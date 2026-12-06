import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareHarmonic } from "./prepareHarmonic";

describe("prepareHarmonic", () => {
  test("splits a direction's reading against n into its constant, cosine and sine terms about u", () => {
    // u = +z, n = (0, 1, 1), x = (1, 0, 1).
    const harmonic = prepareHarmonic({ x: 0, y: 1, z: 1 }, { x: 0, y: 0, z: 1 });
    // alpha = (n . u)(u . x) = 1; n . x - alpha = 0; u x x = (0, 1, 0), so -n . (u x x) = -1.
    assert.deepEqual(harmonic({ x: 1, y: 0, z: 1 }), [1, 0, -1]);
  });

  test("reads n . R(s) x as a + b cos s - c sin s, by Rodrigues' formula", () => {
    const n = { x: 0.3, y: -0.4, z: 0.866 };
    const harmonic = prepareHarmonic(n, { x: 0, y: 0, z: 1 });
    const x = { x: 0.6, y: 0.8, z: 0 };
    const [a, b, c] = harmonic(x);
    for (const degrees of [0, 40, 135, 270]) {
      const s: number = (degrees * Math.PI) / 180;
      // x turned by s about +z.
      const turned = { x: x.x * Math.cos(s) - x.y * Math.sin(s), y: x.x * Math.sin(s) + x.y * Math.cos(s), z: x.z };
      const reading: number = n.x * turned.x + n.y * turned.y + n.z * turned.z;
      assert.ok(Math.abs(a + b * Math.cos(s) - c * Math.sin(s) - reading) <= 1e-12);
    }
  });
});
