import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_primitive_volume(): void {
  function close(a: number, b: number): boolean {
    return nclose(a, b, 1e-12);
  }
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveVolume({
    type: "box",
    width: 2,
    height: 3,
    depth: 4,
}),
    24,
    "box",
  );
  assert.ok(
    close(AutoMovieEnginePhysics.primitiveVolume({ type: "sphere", radius: 1 }), (4 * Math.PI) / 3),
    "sphere",
  );
  assert.ok(
    close(AutoMovieEnginePhysics.primitiveVolume({
    type: "cylinder",
    radius: 1,
    height: 3,
}), 3 * Math.PI),
    "cylinder",
  );
  assert.ok(
    close(AutoMovieEnginePhysics.primitiveVolume({
    type: "cone",
    radius: 3,
    height: 2,
}), 6 * Math.PI),
    "cone",
  );
  assert.ok(
    close(AutoMovieEnginePhysics.primitiveVolume({
    type: "capsule",
    radius: 1,
    height: 2,
}), 2 * Math.PI + (4 * Math.PI) / 3),
    "capsule",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveCentroid({
    type: "cone",
    radius: 1,
    height: 8,
}),
    { x: 0, y: 2, z: 0 },
    "cone centroid",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveCentroid({
    type: "box",
    width: 1,
    height: 1,
    depth: 1,
}),
    { x: 0, y: 0, z: 0 },
    "box centroid",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.primitiveVolume({ type: "sphere", radius: 2 }), (4 / 3) * Math.PI * 8, 1e-12),
    "sphere r2",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.primitiveVolume({
    type: "cylinder",
    radius: 2,
    height: 3,
}), Math.PI * 4 * 3, 1e-12),
    "cylinder r2",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.primitiveVolume({
    type: "cone",
    radius: 2,
    height: 3,
}), (1 / 3) * Math.PI * 4 * 3, 1e-12),
    "cone r2",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.primitiveVolume({
    type: "capsule",
    radius: 2,
    height: 3,
}), Math.PI * 4 * 3 + (4 / 3) * Math.PI * 8, 1e-12),
    "capsule r2",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveVolume({
    type: "plane",
    width: 2,
    depth: 3,
}),
    0,
    "plane",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveCentroid({
    type: "cone",
    radius: 2,
    height: 4,
}),
    { x: 0, y: 1, z: 0 },
    "cone centroid quarter",
  );
  assert.deepEqual(
    AutoMovieEnginePhysics.primitiveCentroid({ type: "sphere", radius: 2 }),
    { x: 0, y: 0, z: 0 },
    "sphere centroid",
  );
}
