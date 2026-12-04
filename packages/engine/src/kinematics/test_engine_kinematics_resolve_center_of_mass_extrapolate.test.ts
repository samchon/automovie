import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_kinematics_resolve_center_of_mass_extrapolate(): void {
  const centre: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
  const velocity: IAutoMovieVector3 = { x: 0.5, y: 0, z: -1 };
  assert.ok(
    vclose(AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(1, 4)(centre, velocity), { x: 1.25, y: 2, z: 2.5 }, ROUNDING),
    "x + v / w0",
  );
  assert.ok(
    vclose(AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(STANDARD_GRAVITY)(centre, velocity), { x: 1.5, y: 2, z: 2 }, ROUNDING),
    "standard gravity by default",
  );
  assert.ok(
    vclose(AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(1.2)(centre, { x: 0, y: 0, z: 0 }), centre, 0),
    "a centre at rest",
  );
  assert.ok(
    vclose(centre, { x: 1, y: 2, z: 3 }, 0) &&
    vclose(velocity, { x: 0.5, y: 0, z: -1 }, 0),
    "the inputs are unchanged",
  );
  assert.ok(
    throwsError(() => AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassExtrapolate(0)),
    "a length of 0 is refused",
  );
}

/** Rounding of one quotient and one sum per component, metres. */
const ROUNDING: number = 1e-12;

/** Standard gravity, m/s^2 (3rd CGPM, 1901). */
const STANDARD_GRAVITY: number = 9.80665;
