import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShapeBox,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { nclose } from "../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../test/src/features/internal/vclose";

/**
 * The same box contact has the same relative depth after a binary scale change.
 *
 * Scenarios:
 *
 * 1. Overlap unequal boxes at metre scale and at a scale smaller than the EPA
 *    tolerance formerly imposed by its one-metre floor. The depth comes from
 *    the least overlap axis and the witnesses lie on its opposing faces.
 */
export function test_engine_physics_shape_pair_contact_scale(): void {
  const origin: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  for (const size of [1, 2 ** -37]) {
    const first: IAutoMoviePhysicalShapeBox = {
      kind: "box",
      id: "first",
      material: "solid",
      transform: origin,
      halfExtents: { x: 3 * size, y: 2 * size, z: size },
    };
    const second: IAutoMoviePhysicalShapeBox = {
      ...first,
      id: "second",
      halfExtents: { x: 2 * size, y: size, z: size },
    };
    const contactAt = AutoMovieEnginePhysics.prepareShapePairContact(
      first,
      second,
    );
    const contact: IAutoMoviePhysicalShapePairContact = contactAt(origin, {
      ...origin,
      position: { x: size, y: size / 2, z: size / 4 },
    });
    const tolerance: number = size * 1e-12;
    assert.ok(
      nclose(contact.distance, -1.75 * size, tolerance) &&
    vclose(contact.normal, { x: 0, y: 0, z: 1 }, 1e-12) &&
    nclose(contact.pointA.z, size, tolerance) &&
    nclose(contact.pointB.z, -0.75 * size, tolerance),
      `depth and face witnesses at scale ${size}`,
    );
  }
}
