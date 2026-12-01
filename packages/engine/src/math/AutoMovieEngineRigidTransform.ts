import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "./AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "./AutoMovieEngineVector3";

/**
 * Rigid frames of a position and a rotation, composed and taken relative to
 * each other: a prop kept in a bone's frame while it rides the bone, a hand
 * kept in the chest's frame while the trunk carries it, an arrow kept in the
 * frame of what it struck.
 *
 * A frame maps a point `p` given in it to `position + rotation p` in its
 * parent; composition is that map's product, as a scene graph composes a
 * node's local transform under its parent's. Positions are metres and
 * rotations unit quaternions. For a frame that also scales, use
 * `AutoMovieEngineTransform` and `AutoMovieEngineMatrix4`.
 *
 * The operations follow Drake's `math::RigidTransform` (BSD-3-Clause,
 * `math/rigid_transform.h`): {@link compose} is its `operator*`,
 * {@link inverse} its `inverse()`, {@link relative} its `InvertAndCompose`,
 * and {@link parent} is `X_WC * X_PC.inverse()` in its frame notation.
 */
export namespace AutoMovieEngineRigidTransform {
  /**
   * Invert a frame: the frame of the parent read in this one, so
   * `compose(frame, inverse(frame))` is the identity.
   *
   * @param frame The frame.
   * @returns The inverse frame, its rotation renormalised.
   */
  export function inverse(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.inverse(frame.rotation),
    );
    return {
      position: AutoMovieEngineVector3.scale(
        AutoMovieEngineQuaternion.rotateVector(rotation, frame.position),
        -1,
      ),
      rotation,
    };
  }

  /**
   * Place a frame given in a parent's frame in the world: `parent · local`.
   *
   * @param parent The parent's world frame.
   * @param local The frame in the parent's frame.
   * @returns The world frame, its rotation renormalised.
   */
  export function compose(
    parent: IAutoMovieRigidTransform,
    local: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    return {
      position: AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(parent.rotation, local.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(parent.rotation, local.rotation),
      ),
    };
  }

  /**
   * Read a world frame in a parent's frame: `parent⁻¹ · world`, the inverse of
   * {@link compose}, so `compose(parent, relative(parent, world))` is `world`.
   *
   * @param parent The parent's world frame.
   * @param world The world frame.
   * @returns The frame in the parent's frame, its rotation renormalised.
   */
  export function relative(
    parent: IAutoMovieRigidTransform,
    world: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      parent.rotation,
    );
    return {
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(world.position, parent.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, world.rotation),
      ),
    };
  }

  /**
   * Find the parent frame that puts a child, held at a frame in its parent, at
   * a world frame: `world · local⁻¹`, so `compose(parent(world, local), local)`
   * is `world`. Use it to place a carrier (a hand, a holster) so the thing it
   * holds lands where it must.
   *
   * @param world The child's destination in the world.
   * @param local The child's frame in its parent's frame.
   * @returns The parent's world frame, its rotation renormalised.
   */
  export function parent(
    world: IAutoMovieRigidTransform,
    local: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        world.rotation,
        AutoMovieEngineQuaternion.inverse(local.rotation),
      ),
    );
    return {
      position: AutoMovieEngineVector3.subtract(
        world.position,
        AutoMovieEngineQuaternion.rotateVector(rotation, local.position),
      ),
      rotation,
    };
  }

  /**
   * Read a resolved bone's world frame.
   *
   * @param bone The bone's world position and rotation, as a resolved skeleton
   *   reports them.
   * @returns The bone's frame; its position and rotation are the bone's own
   *   records, not copies.
   */
  export function bone(
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): IAutoMovieRigidTransform {
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  }
}
