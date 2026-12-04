import type { AutoMovieEnginePhysicalProp } from "@automovie/engine";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { PhysicalPropSlideFixture } from "../../../../test/src/support/physics/PhysicalPropSlideFixture";

const { admitted, near, slide } = PhysicalPropSlideFixture;

/**
 * A transverse slide may stop in the first representable film second.
 *
 * Scenarios:
 *
 * 1. A tiny across-slope launch at film second 1 has a positive physical
 *    stop duration below half a floating-point step of the film clock.
 *    The stop appears at 1 and subsequent samples hold within 1 nm of release.
 */
export function test_engine_physics_prop_slide_rounded_rest(): void {
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const plan: AutoMovieEnginePhysicalProp.ISlidePlan = admitted(
    slide({ x: 1, y: 1, z: 0 }, 2, { ...zero, z: 1e-17 }, 2, 1),
  );
  assert.deepEqual(plan.rest, 1, "rounded stop");
  assert.deepEqual(plan.end, 1, "rounded end");
  assert.deepEqual(
    plan.instants,
    [
    { time: 1, label: "rest" },
],
    "rounded rest instant",
  );
  const held: IAutoMovieMotionFrameSample = plan.at(1.5);
  near("rounded rest position", held.transform.position, zero);
  near("rounded rest velocity", held.velocity, zero);
}
