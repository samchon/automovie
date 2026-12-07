import type { IAutoMoviePhysicalShapeSphere, IAutoMovieRigidTransform } from "@automovie/interface";

import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanColliderDistanceShape } from "./prepareHumanColliderDistanceShape";

const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareHumanColliderDistanceShape", () => {
  test("binds the framing sphere and exact segment distance query for a sphere shape", () => {
    const sphere: IAutoMoviePhysicalShapeSphere = {
      id: "ball",
      kind: "sphere",
      material: "rigid",
      radius: 0.2,
      transform: { position: { x: 0, y: 0, z: 0 }, rotation: ID },
    };
    const prepared = prepareHumanColliderDistanceShape(sphere);
    const pose: IAutoMovieRigidTransform = {
      position: { x: 1, y: 0, z: 0 },
      rotation: ID,
    };
    const ball = prepared.sphere(pose);
    assert.ok(nclose(ball.radius, 0.2, 1e-12));
    assert.deepEqual(ball.centre, pose.position);
    // Segment along y from (1.5, -1, 0) to (1.5, 1, 0) is at distance 0.5 - 0.2 = 0.3 m from the sphere.
    const d: number = prepared.distance(pose)(
      { x: 1.5, y: -1, z: 0 },
      { x: 1.5, y: 1, z: 0 },
    );
    assert.ok(nclose(d, 0.3, 1e-12));
  });
});
