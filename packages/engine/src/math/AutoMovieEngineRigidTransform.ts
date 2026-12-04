import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  inverse as inverseRigidTransform,
  prepareCompose as prepareComposeRigidTransform,
  prepareRelative as prepareRelativeRigidTransform,
  preparePoint as preparePointRigidTransform,
  prepareLocalPoint as prepareLocalPointRigidTransform,
  prepareDirection as prepareDirectionRigidTransform,
  prepareLocalDirection as prepareLocalDirectionRigidTransform,
  prepareParent as prepareParentRigidTransform,
  bone as boneRigidTransform,
} from "../internal/rigid-transforms/rigidTransform";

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
  /** Invert the frame and renormalize its rotation. */
  export function inverse(
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieRigidTransform {
    return inverseRigidTransform(frame);
  }

  /**
   * Bind a reader of parent-relative frames into world space.
   *
   * Renormalize the composed rotation.
   */
  export function prepareCompose(
    parent: IAutoMovieRigidTransform,
  ): (local: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    return prepareComposeRigidTransform(parent);
  }

  /**
   * Bind a reader of world frames into the parent's local space.
   *
   * Invert {@link prepareCompose} and renormalize the relative rotation.
   */
  export function prepareRelative(
    parent: IAutoMovieRigidTransform,
  ): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    return prepareRelativeRigidTransform(parent);
  }

  /**
   * Bind a local-to-parent point transform in metres.
   *
   * Apply the frame's rotation and position as in Drake's `X * p` .
   */
  export function preparePoint(
    frame: IAutoMovieRigidTransform,
  ): (local: IAutoMovieVector3) => IAutoMovieVector3 {
    return preparePointRigidTransform(frame);
  }

  /** Bind the inverse of {@link preparePoint}, in metres. */
  export function prepareLocalPoint(
    frame: IAutoMovieRigidTransform,
  ): (world: IAutoMovieVector3) => IAutoMovieVector3 {
    return prepareLocalPointRigidTransform(frame);
  }

  /**
   * Bind a rotation from local to parent space, preserving direction length.
   */
  export function prepareDirection(
    frame: IAutoMovieRigidTransform,
  ): (local: IAutoMovieVector3) => IAutoMovieVector3 {
    return prepareDirectionRigidTransform(frame);
  }

  /** Bind the inverse of {@link prepareDirection}, preserving length. */
  export function prepareLocalDirection(
    frame: IAutoMovieRigidTransform,
  ): (world: IAutoMovieVector3) => IAutoMovieVector3 {
    return prepareLocalDirectionRigidTransform(frame);
  }

  /**
   * Bind a solver for the parent pose from a child's world pose.
   *
   * Use `world ? local??` and renormalize the rotation.
   */
  export function prepareParent(
    local: IAutoMovieRigidTransform,
  ): (world: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    return prepareParentRigidTransform(local);
  }

  /** Borrow a resolved bone's world position and rotation. */
  export function bone(
    bone: Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation">,
  ): IAutoMovieRigidTransform {
    return boneRigidTransform(bone);
  }
}
