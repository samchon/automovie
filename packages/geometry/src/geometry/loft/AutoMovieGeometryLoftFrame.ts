
import * as implementation from "../../internal/surface-frame/engineLoftFrame";
import type { IAutoMovieLoftSectionFrame } from "./IAutoMovieLoftSectionFrame";

/**
 * Section planes of a chain: where each harmonic section lies in the world.
 *
 * A section's harmonic coefficients are planar coordinates `(x, z)` in mm. A
 * frame places them in the world:
 *
 * ```text
 * P = origin + x * u + z * v;
 * ```
 *
 * With orthonormal in-plane axes `u` and `v`. A chain's stations increase along
 * its length; the side of the plane they advance toward is a property of the
 * chain's layer sequence, not of the frame.
 *
 * ## The horizontal default
 *
 * A layer without a frame lies in the horizontal plane at world height equal to
 * its station: origin `(0, s, 0)`, `u = +X`, `v = +Z`. Every recovered trunk,
 * limb and digit chain uses this default, which reproduces the world height
 * slicing of the saved loft.
 *
 * ## Oriented layers
 *
 * A chain whose sections must turn, such as a foot leaving a horizontal ankle
 * section for sections across its length, or an ear leaving the head surface,
 * gives each principal layer its own frame. Between two layers:
 *
 * - The origin follows a cubic Hermite curve whose end tangents are the
 *   Catmull-Rom differences of the neighbouring layer origins, so the origin
 *   path is C1 across layers;
 * - The orientation follows a cubic Hermite curve on the rotation group, whose
 *   end angular velocities are given per layer (the chain uses the same
 *   three-point differences of its neighbouring layer rotations on both sides
 *   of a layer), so the in-plane axes stay orthonormal and turn with an angular
 *   velocity that is continuous across layers.
 *
 * The angular velocity matters wherever the section plane turns. A point at
 * distance x from the turning axis moves out of the plane at x times the
 * angular velocity; with the spherical linear interpolation (slerp) used
 * before, that speed jumped at every layer, and on skin lying across the plane
 * (the underside of the chin, the nape, the upper lip) each jump was a crease
 * of up to four degrees along the layer. Without angular velocities the
 * interpolation is slerp.
 */
export namespace AutoMovieGeometryLoftFrame {
  /** Horizontal frame at a world height in mm: the default of an unframed layer. */
  export function horizontal(y: number): IAutoMovieLoftSectionFrame {
    return implementation.horizontal(y);
  }

  /**
   * The normal `v x u` of a frame's basis: up for {@link horizontal}.
   *
   * @param frame The frame.
   * @returns The normal, of unit length for an orthonormal basis.
   */
  export function normal(
    frame: IAutoMovieLoftSectionFrame,
  ): [number, number, number] {
    return implementation.normal(frame);
  }

  /** World point of planar coordinates x/z in mm, preserving the supplied basis. */
  export function place(
    frame: IAutoMovieLoftSectionFrame,
    x: number,
    z: number,
  ): [number, number, number] {
    return implementation.place(frame, x, z);
  }

  /**
   * Planar coordinates of a world point projected onto a frame.
   *
   * Used when a child chain assigns phases to vertices it inherits from a
   * parent ring: the inherited ring lies in (or near) the child's end plane,
   * and the projection discards only the off-plane component.
   */
  export function local(
    frame: IAutoMovieLoftSectionFrame,
    p: readonly [number, number, number],
  ): [number, number] {
    return implementation.local(frame, p);
  }

  /**
   * Frame between two layers at unit parameter `t` in `[0, 1]`.
   *
   * @param a Frame of the lower layer.
   * @param b Frame of the upper layer.
   * @param ta Origin tangent at `a` per unit parameter, mm.
   * @param tb Origin tangent at `b` per unit parameter, mm.
   * @param t Unit parameter of the interval.
   * @param wa World angular velocity at `a` per unit parameter, rad; absent
   *   with `wb` for the constant velocity of slerp.
   * @param wb World angular velocity at `b` per unit parameter, rad.
   */
  export function interpolate(
    a: IAutoMovieLoftSectionFrame,
    b: IAutoMovieLoftSectionFrame,
    ta: readonly [number, number, number],
    tb: readonly [number, number, number],
    t: number,
    wa?: readonly [number, number, number],
    wb?: readonly [number, number, number],
  ): IAutoMovieLoftSectionFrame {
    return implementation.interpolate(a, b, ta, tb, t, wa, wb);
  }

  /**
   * World angular velocity, rad per station unit, of the constant turn from
   * frame `a` to frame `b` over a station span.
   *
   * The rotation vector of `Ra^T Rb` in world axes, divided by the span: a turn
   * about a fixed axis leaves that axis in place, so the world vector is the
   * same anywhere along the turn.
   */
  export function rate(
    a: IAutoMovieLoftSectionFrame,
    b: IAutoMovieLoftSectionFrame,
    span: number,
  ): [number, number, number] {
    return implementation.rate(a, b, span);
  }
}
