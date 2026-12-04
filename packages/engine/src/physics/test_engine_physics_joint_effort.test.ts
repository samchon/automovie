import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/predicates";

export function test_engine_physics_joint_effort(): void {
  const base: Parameters<typeof AutoMovieEnginePhysics.physicalJointEffort>[0] =
    {
      effort: 0.8,
      time: 1,
      compliance: 0.25,
    };
  assert.ok(nclose(AutoMovieEnginePhysics.physicalJointEffort(base), 0.8, 1e-12), "undisturbed");
  assert.ok(
    nclose(AutoMovieEnginePhysics.physicalJointEffort({ ...base, override: 0.5 }), 0.5, 1e-12),
    "override",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.physicalJointEffort({ ...base, softenedEnd: 1.2 }), 0.2, 1e-12),
    "deadline ahead",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.physicalJointEffort({ ...base, softenedEnd: 1 }), 0.8, 1e-12),
    "deadline now",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.physicalJointEffort({
    ...base,
    softenedEnd: 0.999,
}), 0.8, 1e-12),
    "deadline passed",
  );
  assert.ok(
    nclose(AutoMovieEnginePhysics.physicalJointEffort({
    ...base,
    recovery: 0.5,
    softenedEnd: 2,
}), 0.1, 1e-12),
    "recovery multiplies",
  );
}
