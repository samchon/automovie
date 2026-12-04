import { AutoMovieEnginePhysics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose, throwsError } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_hull_cube(): void {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [0, 1])
    for (const y of [0, 1]) for (const z of [0, 1]) corners.push({ x, y, z });
  const deepestOnSegment =
    AutoMovieEnginePhysics.preparePhysicalHullSegment(corners);
  const mass = AutoMovieEnginePhysics.hullMass(corners);
  assert.ok(nclose(mass.volume, 1, 1e-12), "volume");
  assert.ok(
    nclose(mass.centerOfMass.x, 0.5, 1e-12) &&
    nclose(mass.centerOfMass.y, 0.5, 1e-12) &&
    nclose(mass.centerOfMass.z, 0.5, 1e-12),
    "centre",
  );
  assert.ok(
    nclose(mass.inertia.x, 1 / 6, 1e-12) &&
    nclose(mass.inertia.y, 1 / 6, 1e-12) &&
    nclose(mass.inertia.z, 1 / 6, 1e-12),
    "inertia",
  );
  assert.ok(
    nclose(deepestOnSegment({ x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }), 0.5, 1e-9),
    "deepest",
  );
  const flat: IAutoMovieVector3[] = [0, 1].flatMap(
    (x: number): IAutoMovieVector3[] =>
      [0, 1].map((y: number): IAutoMovieVector3 => ({ x, y, z: 0 })),
  );
  assert.ok(throwsError(() => AutoMovieEnginePhysics.hullMass(flat)), "flat");
}
