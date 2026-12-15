import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftAperture,
  IAutoMovieHumanLoftApertureConstruction,
} from "@automovie/interface";

import { humanLoftApertureEvaluate } from "../../internal/loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { humanLoftApertureOutline } from "../../internal/loft-sampling/loft-aperture/humanLoftApertureOutline";
import { humanLoftAperturePolyline } from "../../internal/loft-sampling/loft-aperture/humanLoftAperturePolyline";
import { humanLoftApertureRange } from "../../internal/loft-sampling/loft-aperture/humanLoftApertureRange";
import { humanLoftApertureSigned } from "../../internal/loft-sampling/loft-aperture/humanLoftApertureSigned";
import { humanLoftApertureSnap } from "../../internal/loft-sampling/loft-aperture/humanLoftApertureSnap";

/**
 * Openings in the lofted skin, bounded by a closed world curve.
 *
 * An aperture is an anatomical opening such as the palpebral fissure, where
 * the skin ends at the lid margin and the eyeball shows through. The margin
 * is a closed space curve, written as a truncated Fourier series in each
 * world coordinate:
 *
 * ```text
 * P(t) = (x(t), y(t), z(t)),  each a0 + sum_k (a_k cos kt + b_k sin kt)
 * ```
 *
 * The skin around the opening is lofted as if closed (its sections are
 * bridged across the opening); the aperture then removes the bridge by world
 * position, independently of which chain or phase rule produced it:
 *
 * 1. every skin vertex near the opening takes its {@link signed} distance to
 *    the margin seen along the aperture's `forward` axis, negative over the
 *    opening;
 * 2. every triangle is clipped at the zero level of that distance: the
 *    margin crosses an edge where its two vertices differ in sign, a new
 *    vertex is placed there by linear interpolation, and the part over the
 *    opening is dropped.
 *
 * The resulting boundary is an open edge of the skin surface on the margin,
 * which is the anatomy: the skin is not closed over the eye. Clipping works
 * on any mesh, whatever the orientation of the sections that built it, and
 * traces the margin to the mesh resolution.
 */
export namespace AutoMovieHumanLoftAperture {
  /**
   * World point of the margin at phase t.
   *
   * @param aperture Aperture data.
   * @param t Phase in radians.
   */
  export function evaluate(
    aperture: IAutoMovieHumanLoftAperture,
    t: number,
  ): AutoMovieVector3Tuple {
    return humanLoftApertureEvaluate(aperture, t);
  }

  /** Dense margin polyline, used for the range, crossings and the inside test. */
  export function polyline(
    aperture: IAutoMovieHumanLoftAperture,
  ): AutoMovieVector3Tuple[] {
    return humanLoftAperturePolyline(aperture);
  }

  /** Lowest and highest world height of the margin, mm. */
  export function range(
    margin: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanLoftApertureConstruction.RangeResult {
    return humanLoftApertureRange(margin);
  }

  /** Project a dense margin along the aperture's `forward` axis. */
  export function outline(
    aperture: IAutoMovieHumanLoftAperture,
    margin: readonly AutoMovieVector3Tuple[],
  ): IAutoMovieHumanLoftApertureConstruction.IOutline {
    return humanLoftApertureOutline(aperture, margin);
  }

  /**
   * Signed distance from a skin point to the margin, seen along `forward`.
   *
   * The point is projected like the margin; the value is its distance to the
   * projected polyline, negative when the projection lies inside it
   * (even-odd rule). A point outside the depth window, or farther than
   * `reach` mm from the outline's bounding box, is skin elsewhere on the
   * body and gets `+Infinity`. The value is continuous across the margin, so
   * its zero level between two vertices of opposite sign locates the margin
   * on the edge joining them.
   *
   * @param outline Projected margin.
   * @param p Skin point in mm.
   * @param reach Distance beyond the bounding box still measured, mm.
   */
  export function signed(
    outline: IAutoMovieHumanLoftApertureConstruction.IOutline,
    p: Readonly<AutoMovieVector3Tuple>,
    reach: number,
  ): number {
    return humanLoftApertureSigned(outline, p, reach);
  }

  /**
   * Move a point within the projection plane onto the projected margin.
   *
   * The point keeps its depth along `forward`; its in-plane position moves
   * to the nearest point of the projected polyline. Used to place the
   * vertices where the cut crosses the margin exactly on it, instead of
   * where a linear interpolation of the signed distance put them.
   *
   * @param outline Projected margin.
   * @param p Point in mm.
   */
  export function snap(
    outline: IAutoMovieHumanLoftApertureConstruction.IOutline,
    p: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return humanLoftApertureSnap(outline, p);
  }
}
