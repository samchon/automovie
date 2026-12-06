import type { IAutoMovieSwingTwistBasis } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSwingTwistAzimuth } from "./prepareSwingTwistAzimuth";

const BASIS: IAutoMovieSwingTwistBasis.IBasis = {
  u: { x: 0, y: 0, z: 1 },
  f: { x: 1, y: 0, z: 0 },
  a: { x: 0, y: 1, z: 0 },
  e1: { x: 1, y: 0, z: 0 },
  // u x e1 = z x x = +y.
  e2: { x: 0, y: 1, z: 0 },
};

describe("prepareSwingTwistAzimuth", () => {
  test("measures the direction's angle from e1 toward e2 in degrees", () => {
    const azimuth = prepareSwingTwistAzimuth(BASIS);
    assert.equal(azimuth({ x: 1, y: 0, z: 0 }), 0);
    assert.equal(azimuth({ x: 0, y: 1, z: 0 }), 90);
    assert.equal(azimuth({ x: -1, y: 0, z: 0 }), 180);
    // The rest component does not change the azimuth.
    assert.ok(Math.abs(azimuth({ x: 1, y: 1, z: 5 }) - 45) <= 1e-12);
    assert.ok(Math.abs(azimuth({ x: 0, y: -1, z: 0 }) + 90) <= 1e-12);
  });
});
