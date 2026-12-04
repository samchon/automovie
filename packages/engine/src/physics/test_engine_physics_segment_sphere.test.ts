import { AutoMovieEnginePhysicalProjectile } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_segment_sphere(): void {
  const center: IAutoMovieVector3 = v(5, 0, 0);
  const entry: number | null = AutoMovieEnginePhysicalProjectile.segmentSphere(
    v(0, 0, 0),
    v(10, 0, 0),
    center,
    1,
  );
  assert.ok(entry !== null && Math.abs(entry - 0.4) <= ROUNDING, "the entry");
  assert.deepEqual(
    [
    AutoMovieEnginePhysicalProjectile.segmentSphere(v(0, 0, 0), v(10, 0, 0), v(5, 5, 0), 1),
    AutoMovieEnginePhysicalProjectile.segmentSphere(v(0, 0, 0), v(1, 0, 0), center, 1),
    AutoMovieEnginePhysicalProjectile.segmentSphere(v(5, 0, 0), v(10, 0, 0), center, 1),
    AutoMovieEnginePhysicalProjectile.segmentSphere(v(0, 0, 0), v(0, 0, 0), v(0, 0, 0), 1),
    AutoMovieEnginePhysicalProjectile.segmentSphere(v(5, 0, 0), v(5, 0, 0), v(0, 0, 0), 1),
],
    [null, null, 0, 0, null],
    "misses and starts",
  );
  for (const radius of [0, -1])
    assert.ok(
      throwsError(() => AutoMovieEnginePhysicalProjectile.segmentSphere(v(0, 0, 0), v(10, 0, 0), center, radius)),
      `radius ${radius}`,
    );
}

/** Rounding of one square root, as a parameter of the segment. */
const ROUNDING: number = 1e-12;

/** A point. */
function v(x: number, y: number, z: number): IAutoMovieVector3 {
  return { x, y, z };
}
