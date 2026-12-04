import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

/**
 * `AutoMovieEngineHingedArmSwivel.natural` is Kim, Li, Milutinović and Rosen's
 * natural pole (2012, Eq. 13-15): the part of the head-to-wrist vector across
 * the shoulder-to-wrist line, `f' = f - (f . n) n`.
 *
 * Scenarios:
 *
 * 1. Shoulder at the origin, wrist 0.5 m ahead on +Z, head centre 0.3 m up on
 *    +Y: f = (0, -0.3, 0.5) and n = +Z, so the pole is (0, -0.3, 0), the elbow
 *    down.
 * 2. Wrist at (0.3, 0, 0.4) and its mirror (-0.3, 0, 0.4): f . n = 0.5 for
 *    both, so each pole is (0, -0.3, 0), the mirror image of the other.
 * 3. The head on the shoulder-to-wrist line, (0, 0, 0.25), leaves no pole, and
 *    neither does a wrist at the shoulder.
 */
export function test_engine_kinematics_hinged_arm_natural_pole(): void {
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const head: IAutoMovieVector3 = { x: 0, y: 0.3, z: 0 };
  function near(
    a: IAutoMovieVector3 | null,
    b: IAutoMovieVector3,
  ): boolean {
    return (
      a !== null &&
      Math.abs(a.x - b.x) <= 1e-15 &&
      Math.abs(a.y - b.y) <= 1e-15 &&
      Math.abs(a.z - b.z) <= 1e-15
    );
  }

  // 1.
  assert.ok(
    near(AutoMovieEngineHingedArmSwivel.natural(origin, { x: 0, y: 0, z: 0.5 }, head), { x: 0, y: -0.3, z: 0 }),
    "a hand ahead and low puts the elbow down",
  );

  // 2.
  assert.ok(
    near(AutoMovieEngineHingedArmSwivel.natural(origin, { x: 0.3, y: 0, z: 0.4 }, head), { x: 0, y: -0.3, z: 0 }) &&
    near(AutoMovieEngineHingedArmSwivel.natural(origin, { x: -0.3, y: 0, z: 0.4 }, head), { x: 0, y: -0.3, z: 0 }),
    "a mirrored reach takes the mirrored pole",
  );

  // 3.
  assert.ok(
    AutoMovieEngineHingedArmSwivel.natural(origin, { x: 0, y: 0, z: 0.5 }, { x: 0, y: 0, z: 0.25 }) === null &&
    AutoMovieEngineHingedArmSwivel.natural(origin, origin, head) === null,
    "no pole on the arm's line or at the shoulder",
  );
}
