import type {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  axis as axisTransform,
  compose as composeTransform,
  facing as facingTransform,
  identity as identityTransform,
  of as ofTransform,
} from "../../internal/rigid-transforms/transform";

/**
 * The one constructor of {@link IAutoMovieTransform} records: a translation, a
 * rotation and a per-axis scale, metres, a unit quaternion and dimensionless
 * factors.
 *
 * A frame that does not scale carries the unit scale, `(1, 1, 1)`; it is
 * written here once instead of at every site that builds a frame. Every
 * function returns a new record, because callers spread and build on the frames
 * they are given and must never alias one shared record.
 */
export namespace AutoMovieGeometryTransform {
  /** Create a transform with zero translation, identity rotation and unit scale. */
  export function identity(): IAutoMovieTransform {
    return identityTransform();
  }

  /**
   * Assemble a transform from existing translation, rotation and optional scale
   * records.
   *
   * The supplied records are retained by reference. An omitted scale creates a
   * fresh vector of ones.
   */
  export function of(
    translation: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    scale: IAutoMovieVector3 | undefined = undefined,
  ): IAutoMovieTransform {
    return ofTransform(translation, rotation, scale);
  }

  /**
   * A frame at a point whose `+Y` runs along `out` and whose `+X` runs along
   * `along` made square to it, with unit scale.
   *
   * Without `along`, `+X` is some direction square to `out`, the same for equal
   * `out`.
   *
   * @throws {Error} If a direction is zero or the two are parallel.
   */
  export function facing(
    at: IAutoMovieVector3,
    out: IAutoMovieVector3,
    along: IAutoMovieVector3 | undefined = undefined,
  ): IAutoMovieTransform {
    return facingTransform(at, out, along);
  }

  /** The unit direction of one of a frame's axes in its parent's space. */
  export function axis(
    frame: Pick<IAutoMovieTransform, "rotation">,
    name: "x" | "y" | "z",
  ): IAutoMovieVector3 {
    return axisTransform(frame, name);
  }

  /**
   * A child's frame in its parent's space, by the parent's rotation and
   * translation.
   *
   * The child keeps its scale, and the parent's scale is not applied.
   */
  export function compose(
    parent: IAutoMovieTransform,
    child: IAutoMovieTransform,
  ): IAutoMovieTransform {
    return composeTransform(parent, child);
  }
}
