import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { composeRootPivot as composeRootPivotRigidTransform } from "../../internal/rigid-transforms/composeRootPivot";
import { turnPlaced as rotatePacked } from "../../internal/surface-gap/turnPlaced";
import {
  blend as blendRigidTransform,
  bone as boneRigidTransform,
  inverse as inverseRigidTransform,
  prepareCompose as prepareComposeRigidTransform,
  prepareDirection as prepareDirectionRigidTransform,
  prepareLocalDirection as prepareLocalDirectionRigidTransform,
  prepareLocalPoint as prepareLocalPointRigidTransform,
  prepareParent as prepareParentRigidTransform,
  preparePoint as preparePointRigidTransform,
  prepareRelative as prepareRelativeRigidTransform,
} from "../../internal/rigid-transforms/rigidTransform";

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
 * `AutoMovieGeometryTransform` and `AutoMovieGeometryMatrix4`.
 *
 * The operations follow Drake's `math::RigidTransform` (BSD-3-Clause,
 * `math/rigid_transform.h`): {@link prepareCompose} is its `operator*`,
 * {@link inverse} its `inverse()`, {@link prepareRelative} its
 * `InvertAndCompose`, and {@link prepareParent} is `X_WC * X_PC.inverse()` in its frame notation.
 */
export namespace AutoMovieGeometryRigidTransform {
  /**
   * Rotate a direction out of a packed frame (1) or into it (-1).
   * At the given offset, three position coordinates in metres precede the unit quaternion
   * in x, y, z, w order. Translation has no effect. The first three entries
   * of out receive the result and may overlap the placement.
   */
  export function turnPlaced(
    placed: Float64Array, at: number, way: 1 | -1,
    x: number, y: number, z: number, out: Float64Array,
  ): void {
    rotatePacked(placed, at, way, x, y, z, out);
  }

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
    return inverseRigidTransform(frame);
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
    return prepareComposeRigidTransform(parent);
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
    return prepareRelativeRigidTransform(parent);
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
    return preparePointRigidTransform(frame);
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
    return prepareLocalPointRigidTransform(frame);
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
    return prepareDirectionRigidTransform(frame);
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
    return prepareLocalDirectionRigidTransform(frame);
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
    return prepareParentRigidTransform(local);
  }

  /**
   * Blend frames by weight into one frame, as dual quaternion skinning blends
   * the joints of a vertex: a turn about one axis and a slide along it blend
   * into a share of both, and the result never shears or shrinks.
   *
   * @param frames The frames, at least one.
   * @param weights One weight for each frame, at least 0 and not all 0. Only
   *   their ratio counts.
   * @returns The blended frame.
   */
  export function blend(
    frames: readonly IAutoMovieRigidTransform[],
    weights: readonly number[],
  ): IAutoMovieRigidTransform {
    return blendRigidTransform(frames, weights);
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
    return boneRigidTransform(bone);
  }

  /**
   * Compose an external world rigid transform `(R_ext, t_ext)` on the left of a
   * root pose `(R_0, t_0)` whose rotation pivots about bind-pose root joint
   * `bindPivot` (`j_0`): `R_0' = R_ext * R_0`, `t_0' = R_ext * (t_0 + j_0) -
   * j_0 + t_ext`.
   *
   * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
   * `gnm/prediction/fitter/math.py:300-355`.
   *
   * @param root The articulated root pose `(R_0, t_0)`.
   * @param external The external world rigid transform `(R_ext, t_ext)`.
   * @param bindPivot The bind-pose root joint offset `j_0` in metres.
   * @returns The exact composed root pose in binary64.
   */
  export function composeRootPivot(
    root: IAutoMovieRigidTransform,
    external: IAutoMovieRigidTransform,
    bindPivot: IAutoMovieVector3,
  ): IAutoMovieRigidTransform {
    return composeRootPivotRigidTransform(root, external, bindPivot);
  }
}
