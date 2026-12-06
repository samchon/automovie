import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { actorPosition } from "./actorPosition";

// Translate by x = 1, turn 90 degrees about +z and double every axis.
const NODE: IAutoMovieTransform = {
  translation: { x: 1, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
  scale: { x: 2, y: 2, z: 2 },
};

describe("actorPosition", (): void => {
  test("uses the node origin when the actor has no pose root", (): void => {
    assert.equal(actorPosition(null, NODE), NODE.translation);
  });

  test("places the root translation by scale, rotation, then translation", (): void => {
    const root: IAutoMovieTransform = { ...NODE, translation: { x: 1, y: 0, z: 0 } };
    // (1, 0, 0) scales to (2, 0, 0), turns to (0, 2, 0) and moves to (1, 2, 0).
    const placed = actorPosition(root, NODE);
    assert.ok(Math.abs(placed.x - 1) < 1e-15, `x ${placed.x}`);
    assert.ok(Math.abs(placed.y - 2) < 1e-15, `y ${placed.y}`);
    assert.equal(placed.z, 0);
  });
});
