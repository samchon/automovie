import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_projectile_sphere_hit(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const arc: IAutoMovieProjectile = {
    origin: zero,
    velocity: { x: 10, y: 5, z: 0 },
    gravity: { x: 0, y: -10, z: 0 },
  };
  const hit = AutoMovieEnginePhysicalProjectile.sphereHit(
    arc,
    { center: { x: 10, y: 0, z: 0 }, radius: 1 },
    2,
  );
  assert.ok(
    hit !== null &&
    hit.time > 0.8 &&
    hit.time <= 1 &&
    Math.hypot(hit.point.x - 10, hit.point.y, hit.point.z) <= 1 + SURFACE,
    "the surface crossing",
  );
  assert.deepEqual(
    AutoMovieEnginePhysicalProjectile.sphereHit(arc, { center: { x: 0, y: 50, z: 0 }, radius: 1 }, 2),
    null,
    "nothing on the path",
  );
  const line: IAutoMovieProjectile = {
    origin: { x: 0, y: 1, z: 0 },
    velocity: { x: 5, y: 0, z: 0 },
    gravity: zero,
  };
  const sphere = { center: { x: 2, y: 1, z: 0 }, radius: 0.5 };
  assert.deepEqual(
    [
    throwsError(() => AutoMovieEnginePhysicalProjectile.sphereHit(line, sphere, 0, 10)),
    throwsError(() => AutoMovieEnginePhysicalProjectile.sphereHit(line, sphere, 1, 0)),
    throwsError(() => AutoMovieEnginePhysicalProjectile.sphereHit(line, { ...sphere, radius: -1 }, 1, 10)),
],
    [true, true, true],
    "refusals",
  );
}

/** How far a hit point may lie past the sphere's surface, metres. */
const SURFACE: number = 1e-3;
