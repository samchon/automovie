import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareScullSeatPoint } from "./prepareScullSeatPoint";

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.abs(a.x - b.x) < 1e-12 && Math.abs(a.y - b.y) < 1e-12 && Math.abs(a.z - b.z) < 1e-12;
}

describe("prepareScullSeatPoint", () => {
  test("lies half the seat's depth behind its front edge, along the seat's own -Z", () => {
    const centre = prepareScullSeatPoint(0.3);
    assert.ok(near(centre({ x: 1, y: 0.5, z: 2 }, AutoMovieEngineQuaternion.identity()), { x: 1, y: 0.5, z: 1.85 }));
    // A seat turned a quarter about +Y faces +X, so its back half lies toward -X.
    const quarter = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90);
    assert.ok(near(centre({ x: 0, y: 0, z: 0 }, quarter), { x: -0.15, y: 0, z: 0 }));
  });
});
