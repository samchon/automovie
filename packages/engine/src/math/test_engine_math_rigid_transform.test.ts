import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { qclose } from "../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../test/src/support/numeric/vclose";

/**
 * `AutoMovieEngineRigidTransform` composes rigid frames, reads one in
 * another's frame and finds the parent that places a held child.
 *
 * Scenarios:
 *
 * 1. A child 1 m along a parent's +X, the parent at (0, 1, 0) turned 90
 *    degrees about +Y, stands at (0, 1, -1), turned the parent's 90 degrees
 *    and its own.
 * 2. Reading that world frame relative to the parent returns the child's own
 *    frame.
 * 3. The parent that places the child at that world frame is the parent.
 * 4. A resolved bone's frame is its world position and rotation.
 * 5. A frame composed with its inverse is the identity.
 */
export function test_engine_math_rigid_transform(): void {
  const parent: IAutoMovieRigidTransform = {
    position: { x: 0, y: 1, z: 0 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
  };
  const local: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0, z: 0 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(
      30,
    ),
  };

  // 1.
  const world: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareCompose(parent)(
    local,
  );
  TestValidator.predicate(
    "a composed child stands in its parent's frame",
    vclose(world.position, { x: 0, y: 1, z: -1 }, 1e-12) &&
      qclose(
        world.rotation,
        AutoMovieEngineQuaternion.multiply(parent.rotation, local.rotation),
        1e-12,
      ),
  );

  // 2.
  const back: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareRelative(parent)(
    world,
  );
  TestValidator.predicate(
    "a world frame read in its parent's frame is the child's",
    vclose(back.position, local.position, 1e-12) &&
      qclose(back.rotation, local.rotation, 1e-12),
  );

  // 3.
  const found: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.prepareParent(local)(
    world,
  );
  TestValidator.predicate(
    "the parent that places the child is found",
    vclose(found.position, parent.position, 1e-12) &&
      qclose(found.rotation, parent.rotation, 1e-12),
  );

  // 4.
  const frame: IAutoMovieRigidTransform = AutoMovieEngineRigidTransform.bone({
    worldPosition: world.position,
    worldRotation: world.rotation,
  });
  TestValidator.predicate(
    "a bone's frame is its world position and rotation",
    frame.position === world.position && frame.rotation === world.rotation,
  );

  // 5.
  const identity: IAutoMovieRigidTransform =
    AutoMovieEngineRigidTransform.prepareCompose(world)(
      AutoMovieEngineRigidTransform.inverse(world),
    );
  TestValidator.predicate(
    "a frame composed with its inverse is the identity",
    vclose(identity.position, { x: 0, y: 0, z: 0 }, 1e-12) &&
      qclose(identity.rotation, AutoMovieEngineQuaternion.identity(), 1e-12),
  );
}
