import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanArmShapeBoxDistance } from "./prepareHumanArmShapeBoxDistance";

const ID = AutoMovieEngineQuaternion.identity();

describe("prepareHumanArmShapeBoxDistance", () => {
  test("returns -Infinity for non-hull shapes and exact signed box distance for translated/rotated hulls", () => {
    const sphereShape: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "hips",
      part: 0,
      pose: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      shape: {
        id: "s",
        kind: "sphere",
        material: "rigid",
        radius: 0.1,
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      },
      centre: { x: 0, y: 0, z: 0 },
      radius: 0.1,
    };
    assert.equal(
      prepareHumanArmShapeBoxDistance(sphereShape)({ x: 5, y: 0, z: 0 }),
      -Infinity,
    );

    // Axis-aligned hull spanning [-0.1, 0.1] x [-0.2, 0.2] x [-0.3, 0.3], placed at (1, 0, 0).
    const hullShape: IAutoMovieMotionHumanArmGeometry.IShape = {
      bone: "hips",
      part: 1,
      pose: { position: { x: 1, y: 0, z: 0 }, rotation: ID },
      shape: {
        id: "h",
        kind: "hull",
        material: "rigid",
        points: [
          { x: -0.1, y: -0.2, z: -0.3 },
          { x: 0.1, y: 0.2, z: 0.3 },
        ],
        transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
      },
      centre: { x: 1, y: 0, z: 0 },
      radius: 0.4,
    };
    const dist = prepareHumanArmShapeBoxDistance(hullShape);
    // Centre (1, 0, 0): nearest face is x = +-0.1 -> signed distance = -0.1 - 1e-12.
    assert.ok(nclose(dist({ x: 1, y: 0, z: 0 }), -0.1, 1e-9));
    // Outside along +X at (1.4, 0, 0): distance = 0.3.
    assert.ok(nclose(dist({ x: 1.4, y: 0, z: 0 }), 0.3, 1e-9));
    // Outside corner (1.4, 0.6, 0): dx = 0.3, dy = 0.4 -> hypot = 0.5.
    assert.ok(nclose(dist({ x: 1.4, y: 0.6, z: 0 }), 0.5, 1e-9));
  });
});
