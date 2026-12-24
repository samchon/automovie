import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IAutoMovieHumanSurfaces } from "../../typings/IAutoMovieHumanSurfaces";
import { prepareResolveHumanoidSurfacePlace } from "./prepareResolveHumanoidSurfacePlace";

// The bone stands at (10, 20, 30), turned a quarter about +y: local (x, y, z) lands on (z, y, -x).
const BONE = { worldPosition: { x: 10, y: 20, z: 30 }, worldRotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } };
const FRAME: IAutoMovieHumanSurfaces.IFrame = {
  bone: "head",
  point: { x: 2, y: 3, z: 4 },
  normal: { x: 1, y: 0, z: 0 },
  forward: { x: 0, y: 0, z: 1 },
};

function close(actual: IAutoMovieVector3 | undefined, expected: IAutoMovieVector3): void {
  assert.ok(actual !== undefined);
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(Math.abs(actual[axis] - expected[axis]) <= 1e-12, `${axis}: received ${actual[axis]}, expected ${expected[axis]}`);
}

describe("prepareResolveHumanoidSurfacePlace", () => {
  test("places the point, the normal and the forward by the bone", () => {
    const placed = prepareResolveHumanoidSurfacePlace(FRAME)(BONE);
    close(placed.point, { x: 14, y: 23, z: 28 });
    close(placed.normal, { x: 0, y: 0, z: -1 });
    close(placed.forward, { x: 1, y: 0, z: 0 });
  });

  test("leaves the forward out for a frame without one", () => {
    const { forward: _forward, ...bare } = FRAME;
    assert.equal("forward" in prepareResolveHumanoidSurfacePlace(bare)(BONE), false);
  });
});
