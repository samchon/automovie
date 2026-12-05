import type { IAutoMovieHumanLoftAperture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureEvaluate } from "./humanLoftApertureEvaluate";

describe("humanLoftApertureEvaluate", () => {
  test("sums each axis's Fourier series [a0, a1, b1, a2, b2, ...] in the angle", () => {
    // Order 2: x = 1 + 2 cos t, y = 3 sin t, z = 5 + cos 2t - sin 2t.
    const aperture: IAutoMovieHumanLoftAperture = {
      name: "ellipse",
      order: 2,
      coefficients: [1, 2, 0, 0, 0, 0, 0, 3, 0, 0, 5, 0, 0, 1, -1],
      forward: [0, 0, 1],
      depth: 1,
    };
    for (const t of [0, 0.4, Math.PI / 2, 3]) {
      const [x, y, z] = humanLoftApertureEvaluate(aperture, t);
      assert.ok(Math.abs(x - (1 + 2 * Math.cos(t))) < 1e-14);
      assert.ok(Math.abs(y - 3 * Math.sin(t)) < 1e-14);
      assert.ok(Math.abs(z - (5 + Math.cos(2 * t) - Math.sin(2 * t))) < 1e-14);
    }
  });

  test("reads a constant point at order 0", () => {
    assert.deepEqual(
      humanLoftApertureEvaluate({ name: "point", order: 0, coefficients: [1, 2, 3], forward: [0, 0, 1], depth: 1 }, 2),
      [1, 2, 3],
    );
  });
});
