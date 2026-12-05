import type { HumanLandmarkSurfaceV } from "../internal/body-surface/landmark-surface/HumanLandmarkSurfaceV";
import { humanLandmarkSurfaceCreate } from "../internal/body-surface/landmark-surface/humanLandmarkSurfaceCreate";

/**
 * A dividing surface through landmarks about a centre: the surface two neighbouring parts take complementary sides of, so that no skin
 * is fitted twice and the curve they meet on is one curve.
 *
 * The landmarks' least-squares plane is the surface's base; its normal points toward `toward`. The centre is projected onto that plane.
 * About it, in the plane's own polar chart, the surface stands off the plane by an offset that is the periodic natural cubic through
 * the landmarks' offsets at their phases: a graph over the plane that passes through every landmark. A point is on the far side where
 * its own offset exceeds the surface's at its phase.
 *
 * It is the armscye's landmark loop as `test/src/reference-conics/FamilyConicLoop.ts` builds it for the fit (construction.md, Ports:
 * "The loop passes through the landmarks that define it by their published definitions"), without the reference: the fit clips the
 * trunk and the arm by that surface, and the figure cuts the arm's own skin by the same surface to find where the two meet.
 */
export namespace AutoMovieHumanLandmarkSurface {
  /**
   * The surface.
   *
   * @evidence contracts/development/design.md#principled-representation The base plane's frame and one reading: the signed distance past the surface along the plane's normal.
   * @evidence contracts/development/design.md#minimal-and-owned-surface Each member is read by the loop's generator or its test.
   * @evidence contracts/development/design.md#prohibited-design-shortcuts No radius is stored: where the surface meets a skin is the reader's to find on that skin.
   * @evidence contracts/development/common.md#meaningful-documentation Members state frames and units.
   */
  export interface ISurface {
    /** The centre projected onto the base plane, mm. */
    origin: [number, number, number];

    /** The base plane's unit normal, toward the far side. */
    normal: [number, number, number];

    /** How far a point stands past the surface along the normal, mm; positive on the far side. */
    side: (p: HumanLandmarkSurfaceV) => number;
  }

  /**
   * Build the surface.
   *
   * @param centre The point the polar chart turns about, mm: a joint centre between the landmarks.
   * @param landmarks At least three points of the surface, mm, not collinear and at distinct phases about the centre.
   * @param toward A point on the far side, mm.
   *
   * @evidence contracts/development/implementation.md#principled-implementation The plane's normal is the eigenvector of the landmarks' scatter with the least eigenvalue, found by power iteration on `trace I - S`; the offsets are joined by the periodic natural cubic, whose second derivatives solve one cyclic system.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure Plane, chart, spline, one closure.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than three landmarks, landmarks at one phase and a centre on a landmark are refused.
   * @evidence contracts/development/implementation.md#efficient-algorithms A fixed 200 iterations for the normal and one elimination in the landmark count; each read is linear in it.
   * @evidence contracts/development/implementation.md#reuse-equivalent-work The plane, the chart and the spline are prepared once and serve every read.
   * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure retains the knots and their second derivatives.
   * @evidence contracts/development/common.md#meaningful-documentation States each input's role and each refusal.
   */
  export function create(centre: HumanLandmarkSurfaceV, landmarks: readonly HumanLandmarkSurfaceV[], toward: HumanLandmarkSurfaceV): ISurface {
    return humanLandmarkSurfaceCreate(centre, landmarks, toward);
  }
}
