import { PhysicalPropSlideFixture } from "../../../../test/src/support/physics/PhysicalPropSlideFixture";

const { refused, slide } = PhysicalPropSlideFixture;

/**
 * A prop slide requires a forward read window.
 *
 * Scenarios:
 *
 * 1. A reversed or zero-length window refuses even when the prop is holding
 *    on a level plane and would otherwise stop at the start.
 */
export function test_engine_physics_prop_slide_interval(): void {
  for (const end of [0.99, 1])
    refused(
      slide({ x: 0, y: 1, z: 0 }, 0.5, { x: 0, y: 0, z: 0 }, end, 1),
      "interval",
      "end",
    );
}
