import { AutoMovieEngineWind } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { vclose } from "../../../../../test/src/features/internal/vclose";

export function test_engine_physics_wind_force(): void {
  near("head-on", force(FACING_X, STILL, { x: -10, y: 0, z: 0 }, 0, false), {
    x: -120,
    y: 0,
    z: 0,
  });
  near(
    "behind one-sided",
    force(FACING_X, STILL, { x: 10, y: 0, z: 0 }, 0, false),
    { x: 0, y: 0, z: 0 },
  );
  near(
    "behind two-sided",
    force(FACING_X, STILL, { x: 10, y: 0, z: 0 }, 0, true),
    { x: 120, y: 0, z: 0 },
  );
  near(
    "oblique",
    force(
      { x: 0, y: 1, z: 0 },
      { x: 10 * Math.sin(Math.PI / 3), y: 10 * Math.cos(Math.PI / 3), z: 0 },
      { x: 0, y: 0, z: 0 },
      1,
      false,
    ),
    { x: -6.961524227066325, y: -107.94228634059948, z: 0 },
  );
  near(
    "within ten degrees",
    force(FACING_X, { x: 10, y: 1, z: 0 }, STILL, 1, false),
    { x: -120, y: -12, z: 0 },
  );
  near(
    "with the air",
    force(FACING_X, { x: 3, y: 0, z: 0 }, { x: 3, y: 0, z: 0 }, 1, true),
    { x: 0, y: 0, z: 0 },
  );
}

/** A plate's normal along +X. */
const FACING_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** No velocity. */
const STILL: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function force(
  normal: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  air: IAutoMovieVector3,
  lift: number,
  twoSided: boolean,
): IAutoMovieVector3 {
  return AutoMovieEngineWind.force({
    area: 2,
    normal,
    velocity,
    air,
    drag: 1,
    lift,
    twoSided,
    density: 1.2,
  });
}

function near(
  label: string,
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
): void {
  assert.ok(vclose(actual, expected, 1e-9), `${label}: ${JSON.stringify(actual)}`);
}
