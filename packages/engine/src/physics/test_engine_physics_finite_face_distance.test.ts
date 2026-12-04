import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_physics_finite_face_distance(): void {
  const distance = AutoMovieEnginePhysics.prepareFiniteFaceDistance(0.1, 0.02);
  assert.deepEqual(distance({ x: 0.09, y: 0, z: 0.01 }), 0, "on face");
  assert.deepEqual(distance({ x: 0, y: -0.003, z: 0 }), 0.003, "behind face");
  assert.ok(nclose(distance({ x: 0, y: 0, z: -0.021 }), 0.001, 1e-15), "past edge");
  assert.ok(
    nclose(distance({ x: -0.100001, y: 0.000002, z: 0.020002 }), 0.000003, 1e-15),
    "diagonal corner miss",
  );
  const tiny = AutoMovieEnginePhysics.prepareFiniteFaceDistance(1e-13, 1e-13);
  assert.ok(
    nclose(tiny({ x: 2e-13, y: -2e-13, z: 3e-13 }), 3e-13, 1e-27),
    "sub-picometre corner miss",
  );
}
