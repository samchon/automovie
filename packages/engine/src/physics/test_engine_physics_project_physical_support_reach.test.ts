import { AutoMovieEnginePhysics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalTolerance } from "../../../../test/src/features/internal/PhysicalTolerance";

export function test_engine_physics_project_physical_support_reach(): void {
  for (const count of [2, 4]) {
    const supports: Parameters<
      typeof AutoMovieEnginePhysics.projectPhysicalSupportReach
    >[0]["supports"] = Array.from(
      { length: count },
      (
        _: unknown,
        index: number,
      ): Parameters<
        typeof AutoMovieEnginePhysics.projectPhysicalSupportReach
      >[0]["supports"][number] => ({
        origin: { x: index * 0.2, y: 1, z: (index % 2) * 0.2 },
        target: { x: index * 0.2 + 0.4, y: 0, z: (index % 2) * 0.2 },
        radius: 0.95,
      }),
    );
    const before: string = JSON.stringify(supports);
    const result: ReturnType<typeof AutoMovieEnginePhysics.projectPhysicalSupportReach> =
      AutoMovieEnginePhysics.projectPhysicalSupportReach({
        supports,
        maximumTranslation: 0.5,
        iterations: 8,
        tolerance: PhysicalTolerance.ROUNDING,
      });
    assert.deepEqual(
      result.converged &&
    result.maximumExcess <= PhysicalTolerance.ROUNDING &&
    Math.hypot(result.translation.x, result.translation.y, result.translation.z) <= 0.5,
      true,
      `${count} support balls converge without moving goals`,
    );
    assert.deepEqual(
      JSON.stringify(supports),
      before,
      "borrowed support declarations stay unchanged",
    );
  }
  const conflict: ReturnType<typeof AutoMovieEnginePhysics.projectPhysicalSupportReach> =
    AutoMovieEnginePhysics.projectPhysicalSupportReach({
      supports: [-2, 2].map(
        (
          x: number,
        ): Parameters<
          typeof AutoMovieEnginePhysics.projectPhysicalSupportReach
        >[0]["supports"][number] => ({
          origin: { x: 0, y: 0, z: 0 },
          target: { x, y: 0, z: 0 },
          radius: 0.5,
        }),
      ),
      maximumTranslation: 0.25,
      iterations: 8,
      tolerance: 0.001,
    });
  assert.deepEqual(
    !conflict.converged &&
    conflict.maximumExcess >= 1.5 &&
    Math.hypot(conflict.translation.x, conflict.translation.y, conflict.translation.z) <= 0.25,
    true,
    "incompatible reaches retain their actual residual",
  );
}
