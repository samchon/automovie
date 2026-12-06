import type { IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistDirection } from "./prepareSwingTwistDirection";
import { prepareSwingTwistRay } from "./prepareSwingTwistRay";

const BASIS: IAutoMovieSwingTwistBasis.IBasis = {
  u: { x: 0, y: 0, z: 1 },
  f: { x: 1, y: 0, z: 0 },
  a: { x: 0, y: 1, z: 0 },
  e1: { x: 1, y: 0, z: 0 },
  // u x e1 = z x x = +y.
  e2: { x: 0, y: 1, z: 0 },
};

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(actual[key] - expected[key]) <= 1e-12, `${key}: ${actual[key]} vs ${expected[key]}`);
}

describe("prepareSwingTwistRay", () => {
  test("fixes the azimuth and swings along it", () => {
    near(prepareSwingTwistRay(BASIS)(45)(90), { x: Math.SQRT1_2, y: Math.SQRT1_2, z: 0 });
  });

  test("agrees with the direction at every swing", () => {
    const ray = prepareSwingTwistRay(BASIS)(-70);
    const direction = prepareSwingTwistDirection(BASIS);
    for (const swing of [0, 25, 90, 170]) near(ray(swing), direction(swing, -70));
  });
});
