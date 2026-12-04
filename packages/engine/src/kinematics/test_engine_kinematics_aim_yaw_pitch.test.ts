import { AutoMovieEngineKinematics } from "@automovie/engine";
import type { IAutoMovieYawPitch } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";

/** Rounding of one `atan2` and one rotation. */
const ROUNDING: number = 1e-9;

/** The origin. */
const ORIGIN: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

export function test_engine_kinematics_aim_yaw_pitch(): void {
  const ahead: IAutoMovieYawPitch = AutoMovieEngineKinematics.aimYawPitch(
    ORIGIN,
    { x: 0, y: 0, z: 1 },
    0,
  );
  const side: IAutoMovieYawPitch = AutoMovieEngineKinematics.aimYawPitch(
    ORIGIN,
    { x: 1, y: 0, z: 0 },
    0,
  );
  assert.ok(
    nclose(ahead.yawDeg, 0, ROUNDING) &&
    nclose(ahead.pitchDeg, 0, ROUNDING) &&
    nclose(side.yawDeg, 90, ROUNDING),
    "ahead and aside",
  );
  const rise: IAutoMovieYawPitch = AutoMovieEngineKinematics.aimYawPitch(
    ORIGIN,
    { x: 0, y: 1, z: 1 },
    0,
  );
  const up: IAutoMovieYawPitch = AutoMovieEngineKinematics.aimYawPitch(
    ORIGIN,
    { x: 0, y: 1, z: 0 },
    0,
  );
  assert.ok(nclose(rise.pitchDeg, 45, ROUNDING) && nclose(up.pitchDeg, 90, ROUNDING), "pitch");
  assert.ok(
    nclose(AutoMovieEngineKinematics.aimYawPitch(ORIGIN, { x: 0, y: 0, z: 1 }, 90).yawDeg, -90, ROUNDING),
    "a turned actor",
  );
  assert.deepEqual(
    AutoMovieEngineKinematics.aimYawPitch({ x: 2, y: 2, z: 2 }, { x: 2, y: 2, z: 2 }, 30),
    { yawDeg: 0, pitchDeg: 0 },
    "no direction",
  );
}
