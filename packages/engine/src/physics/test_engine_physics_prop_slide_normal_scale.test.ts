import {
  AutoMovieEngineGravity,
  type AutoMovieEnginePhysicalProp,
} from "@automovie/engine";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalPropSlideFixture } from "../../../../test/src/support/physics/PhysicalPropSlideFixture";
import { nclose } from "../../../../test/src/features/internal/nclose";

const { admitted, slide } = PhysicalPropSlideFixture;

/**
 * A transverse slide keeps its direction when the supplied normal is scaled.
 *
 * Scenarios:
 *
 * 1. A plane with equal normal components has grade √2. At twice that
 *    friction, a transverse launch rests at the angle-dependent second.
 * 2. An equal-component normal scaled to 1e308 describes the same plane.
 */
export function test_engine_physics_prop_slide_normal_scale(): void {
  const speed: number = Math.sqrt(38);
  const along: number = 15 / Math.sqrt(6);
  const pull: number = AutoMovieEngineGravity.STANDARD * Math.sqrt(2 / 3);
  const expected: number = (2 * speed + along) / (3 * pull);
  for (const scale of [1, 1e308]) {
    const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
      slide(
        { x: scale, y: scale, z: scale },
        2 * Math.SQRT2,
        { x: 2, y: -5, z: 3 },
        2,
      ),
    );
    assert.ok(
      nclose(plan.rest, expected, 1e-12),
      `rest second with normal scale ${scale}: ${plan.rest}`,
    );
  }
}
