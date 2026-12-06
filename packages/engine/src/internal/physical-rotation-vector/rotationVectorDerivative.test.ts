import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { rotationVectorDerivative } from "./rotationVectorDerivative";
import { rotationVectorVelocity } from "./rotationVectorVelocity";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): void {
  assert.ok(Math.abs(a.x - b.x) <= tolerance, `x ${a.x} vs ${b.x}`);
  assert.ok(Math.abs(a.y - b.y) <= tolerance, `y ${a.y} vs ${b.y}`);
  assert.ok(Math.abs(a.z - b.z) <= tolerance, `z ${a.z} vs ${b.z}`);
}

describe("rotationVectorDerivative", () => {
  test("is the identity at the zero vector", () => {
    const w: IAutoMovieVector3 = { x: 0.4, y: -1.2, z: 2.5 };
    near(rotationVectorDerivative({ x: 0, y: 0, z: 0 }, w), w, 0);
  });

  test("passes a velocity along the rotation axis unchanged", () => {
    const v: IAutoMovieVector3 = { x: 0, y: 0, z: 2.0 };
    const w: IAutoMovieVector3 = { x: 0, y: 0, z: -0.7 };
    near(rotationVectorDerivative(v, w), w, 1e-15);
  });

  test("inverts the left Jacobian on both sides of the series switch and near π", () => {
    const vectors: IAutoMovieVector3[] = [
      { x: 1e-6, y: 2e-6, z: -1e-6 },
      { x: 0.5, y: -0.3, z: 0.8 },
      { x: 0, y: 3.1, z: 0 },
    ];
    const w: IAutoMovieVector3 = { x: 0.9, y: 0.2, z: -0.4 };
    for (const v of vectors)
      near(rotationVectorVelocity(v, rotationVectorDerivative(v, w)), w, 1e-9);
  });

  test("matches the first-order form w - ½ v × w for a small vector", () => {
    const v: IAutoMovieVector3 = { x: 1e-3, y: 0, z: 0 };
    const w: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
    // v × w = (0, 0, 1e-3), so the derivative's z is -5e-4 to first order.
    const d = rotationVectorDerivative(v, w);
    assert.ok(Math.abs(d.z + 5e-4) < 1e-9);
  });
});
