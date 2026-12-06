import type { IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistAzimuth } from "./prepareSwingTwistAzimuth";
import { prepareSwingTwistDirection } from "./prepareSwingTwistDirection";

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

describe("prepareSwingTwistDirection", () => {
  test("swings the rest direction by degrees toward the azimuth", () => {
    const direction = prepareSwingTwistDirection(BASIS);
    near(direction(90, 0), { x: 1, y: 0, z: 0 });
    near(direction(60, 90), { x: 0, y: Math.sqrt(3) / 2, z: 0.5 });
  });

  test("is read back by the azimuth", () => {
    const azimuth = prepareSwingTwistAzimuth(BASIS);
    const direction = prepareSwingTwistDirection(BASIS);
    for (const a of [-150, -30, 0, 45, 120]) assert.ok(Math.abs(azimuth(direction(40, a)) - a) <= 1e-9);
  });
});
