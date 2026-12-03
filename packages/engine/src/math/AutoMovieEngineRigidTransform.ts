import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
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
 * `math/rigid_transform.h`): {@link prepareCompose} is its `operator*`,
 * {@link inverse} its `inverse()`, {@link prepareRelative} its
 * `InvertAndCompose`, and {@link prepareParent} is `X_WC * X_PC.inverse()` in its frame notation.
 */
export namespace AutoMovieEngineRigidTransform {
  /**
   * Invert a frame: the frame of the parent read in this one, so
   * `prepareCompose(frame)(inverse(frame))` is the identity.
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
   * Prepare the placement in the world of frames given in a parent's frame:
   * `parent · local`.
   *
   * @param parent The parent's world frame.
   * @returns A reader of the world frame of a frame `local` of the parent, its
   *   rotation renormalised.
   */
  export function prepareCompose(
    parent: IAutoMovieRigidTransform,
  ): (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    return (local: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineVector3.add(
        parent.position,
        AutoMovieEngineQuaternion.rotateVector(parent.rotation, local.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(parent.rotation, local.rotation),
      ),
    });
  }

  /**
   * Prepare the reading of world frames in a parent's frame: `parent⁻¹ ·
   * world`, the inverse of {@link prepareCompose}, so
   * `prepareCompose(parent)(prepareRelative(parent)(world))` is `world`.
   *
   * @param parent The parent's world frame.
   * @returns A reader of a frame `world` in the parent's frame, its rotation
   *   renormalised.
   */
  export function prepareRelative(
    parent: IAutoMovieRigidTransform,
  ): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      parent.rotation,
    );
    return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
      position: AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(world.position, parent.position),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(inverse, world.rotation),
      ),
    });
  }

  /**
   * Prepare the placement of points given in a frame in the frame's parent:
   * `position + rotation p`, Drake's `X * p`.
   *
   * @param frame The frame.
   * @returns A reader of the place in the frame's parent of a point `local` of
   *   the frame, metres.
   */
  export function preparePoint(
    frame: IAutoMovieRigidTransform,
  ): (local: IAutoMovieVector3) => IAutoMovieVector3 {
    return (local: IAutoMovieVector3): IAutoMovieVector3 => {
      const position: IAutoMovieVector3 = frame.position;
      const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        local,
      );
      point.x = position.x + point.x;
      point.y = position.y + point.y;
      point.z = position.z + point.z;
      return point;
    };
  }

  /**
   * Prepare the reading of points of a frame's parent in the frame, the inverse
   * of {@link preparePoint}.
   *
   * @param frame The frame.
   * @returns A reader of a point `world` of the frame's parent in the frame,
   *   metres.
   */
  export function prepareLocalPoint(
    frame: IAutoMovieRigidTransform,
  ): (world: IAutoMovieVector3) => IAutoMovieVector3 {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return (world: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(
        inverse,
        AutoMovieEngineVector3.subtract(world, frame.position),
      );
  }

  /**
   * Prepare the turn of directions given in a frame into the frame's parent;
   * the frame's position does not move them.
   *
   * @param frame The frame.
   * @returns A reader of a direction `local` of the frame in the frame's
   *   parent, of the same length.
   */
  export function prepareDirection(
    frame: IAutoMovieRigidTransform,
  ): (local: IAutoMovieVector3) => IAutoMovieVector3 {
    return (local: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, local);
  }

  /**
   * Prepare the reading of directions of a frame's parent in the frame, the
   * inverse of {@link prepareDirection}.
   *
   * @param frame The frame.
   * @returns A reader of a direction `world` of the frame's parent in the
   *   frame, of the same length.
   */
  export function prepareLocalDirection(
    frame: IAutoMovieRigidTransform,
  ): (world: IAutoMovieVector3) => IAutoMovieVector3 {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      frame.rotation,
    );
    return (world: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineQuaternion.rotateVector(inverse, world);
  }

  /**
   * Prepare the parent frame that puts a child, held at a frame in its parent,
   * at a world frame: `world · local⁻¹`, so
   * `prepareCompose(prepareParent(local)(world))(local)` is `world`. Use it to place a carrier (a hand, a holster) so the thing it
   * holds lands where it must.
   *
   * @param local The child's frame in its parent's frame.
   * @returns A reader of the parent's world frame for the child's destination
   *   `world`, its rotation renormalised.
   */
  export function prepareParent(
    local: IAutoMovieRigidTransform,
  ): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      local.rotation,
    );
    return (world: IAutoMovieRigidTransform): IAutoMovieRigidTransform => {
      const rotation: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(world.rotation, inverse),
        );
      return {
        position: AutoMovieEngineVector3.subtract(
          world.position,
          AutoMovieEngineQuaternion.rotateVector(rotation, local.position),
        ),
        rotation,
      };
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
