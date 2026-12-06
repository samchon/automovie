import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationVectorVelocity } from "./rotationVectorVelocity";

describe("rotationVectorVelocity", () => {
  test("is the identity at the zero vector", () => {
    const d: IAutoMovieVector3 = { x: -0.3, y: 0.6, z: 1.4 };
    assert.deepEqual(rotationVectorVelocity({ x: 0, y: 0, z: 0 }, d), d);
  });

  test("applies J = I + (1 - cos θ)/θ² [v]× + (θ - sin θ)/θ³ [v]×² at a quarter turn", () => {
    const theta: number = Math.PI / 2;
    const v: IAutoMovieVector3 = { x: 0, y: 0, z: theta };
    const d: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    // [v]× d = (0, θ, 0); [v]×² d = (-θ², 0, 0).
    const expected: IAutoMovieVector3 = {
      x: 1 - ((theta - Math.sin(theta)) / theta ** 3) * theta * theta,
      y: ((1 - Math.cos(theta)) / (theta * theta)) * theta,
      z: 0,
    };
    const w = rotationVectorVelocity(v, d);
    assert.ok(Math.abs(w.x - expected.x) < 1e-15);
    assert.ok(Math.abs(w.y - expected.y) < 1e-15);
    assert.equal(w.z, 0);
  });

  test("agrees with the series below the switch angle", () => {
    const v: IAutoMovieVector3 = { x: 0, y: 0, z: 9e-6 };
    const d: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const w = rotationVectorVelocity(v, d);
    assert.ok(Math.abs(w.y - 0.5 * 9e-6) < 1e-15);
  });
});
