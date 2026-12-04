import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_support_point(): void {
  const h: number = Math.SQRT1_2;
  const pose: IAutoMovieRigidTransform = {
    position: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: h, w: h },
  };
  const placed = AutoMovieEnginePhysics.preparePhysicalSupportPoint({
    x: 1,
    y: 0,
    z: 0,
  })(pose);
  assert.ok(
    nclose(placed.x, 1, 1e-12) &&
    nclose(placed.y, 3, 1e-12) &&
    nclose(placed.z, 3, 1e-12),
    "placed",
  );
  const bare = AutoMovieEnginePhysics.preparePhysicalSupportPoint()(pose);
  assert.deepEqual(bare, { x: 1, y: 2, z: 3 }, "origin");
  assert.ok(bare !== pose.position, "copy");
}
