import { AutoMovieEngineKinematics } from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

export function test_engine_kinematics_resolve_center_of_mass_pendulum(): void {
  assert.deepEqual(
    AutoMovieEngineKinematics.AUTO_MOVIE_CENTER_OF_MASS_PENDULUM,
    1.34,
    "Hof's factor",
  );
  assert.ok(
    nclose(AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(0.9), 1.206, ROUNDING) &&
    nclose(AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(0.75), 1.005, ROUNDING),
    "1.34 hip heights",
  );
  assert.ok(
    AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(0) === 0,
    "no hip height",
  );
}

/** Rounding of one product, metres. */
const ROUNDING: number = 1e-15;
