import { AutoMovieEngineVector3 } from "@automovie/engine";
import { assert, describe, test } from "../../../../../../../test/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { inverseRightJacobian } from "./inverseRightJacobian";

function close(a: IAutoMovieVector3, b: IAutoMovieVector3, tolerance: number): void {
  for (const key of ["x", "y", "z"] as const) assert.ok(Math.abs(a[key] - b[key]) <= tolerance);
}

describe("inverseRightJacobian", () => {
  test("is the identity at the zero rotation", () => {
    const rate: IAutoMovieVector3 = { x: 0.4, y: -1, z: 2 };
    assert.deepEqual(inverseRightJacobian({ x: 0, y: 0, z: 0 }, rate), rate);
  });

  test("passes a rate along the rotation axis unchanged", () => {
    // phi x rate = 0 when they are parallel.
    const phi: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0 };
    assert.deepEqual(inverseRightJacobian(phi, { x: 0, y: 3, z: 0 }), { x: 0, y: 3, z: 0 });
  });

  test("matches the closed form for a perpendicular rate", () => {
    // Sola et al. eq. 145 with phi = theta z, w = x: J^-1 w = w + (theta/2) y
    // + c(theta) theta^2 (-x), c = 1/theta^2 - (1 + cos)/(2 theta sin).
    const theta: number = 0.9;
    const c: number = 1 / theta ** 2 - (1 + Math.cos(theta)) / (2 * theta * Math.sin(theta));
    close(
      inverseRightJacobian({ x: 0, y: 0, z: theta }, { x: 1, y: 0, z: 0 }),
      { x: 1 - c * theta ** 2, y: theta / 2, z: 0 },
      1e-15,
    );
  });

  test("joins its series and closed form at the small-angle switch", () => {
    // Both sides of 1e-4 agree to the series' next term, angle^4 / 30240.
    const rate: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
    const below = inverseRightJacobian({ x: 0, y: 0, z: 0.99e-4 }, rate);
    const above = inverseRightJacobian({ x: 0, y: 0, z: 1.01e-4 }, rate);
    close(below, above, 1e-5);
    assert.ok(AutoMovieEngineVector3.length(below) > 0);
  });
});
