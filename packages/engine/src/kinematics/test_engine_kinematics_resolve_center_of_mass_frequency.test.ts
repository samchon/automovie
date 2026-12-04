import { AutoMovieEngineKinematics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";

export function test_engine_kinematics_resolve_center_of_mass_frequency(): void {
  const frequency: typeof AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency =
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency;
  assert.ok(nclose(frequency(STANDARD_GRAVITY), 1, ROUNDING), "standard gravity by default");
  assert.ok(
    nclose(frequency(0.25, 1), 2, ROUNDING) &&
    nclose(frequency(4, 4), 1, ROUNDING),
    "sqrt(g / l)",
  );
  for (const [label, task] of [
    ["a length of 0", () => frequency(0)],
    ["a negative length", () => frequency(-1)],
    ["a gravity of 0", () => frequency(1, 0)],
  ] as const)
    assert.ok(throwsError(task), `${label} is refused`);
}

/** Rounding of one quotient and one square root, radians per second. */
const ROUNDING: number = 1e-15;

/** Standard gravity, m/s^2 (3rd CGPM, 1901). */
const STANDARD_GRAVITY: number = 9.80665;
