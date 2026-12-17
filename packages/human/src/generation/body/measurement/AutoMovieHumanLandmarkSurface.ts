import type { HumanLandmarkSurfaceV } from "../../../internal/body-surface/landmark-surface/HumanLandmarkSurfaceV";
import { humanLandmarkSurfaceCreate } from "../../../internal/body-surface/landmark-surface/humanLandmarkSurfaceCreate";

/**
 * A dividing surface through landmarks about a centre: the surface two neighbouring parts take complementary sides of, so that no skin
 * is fitted twice and the curve they meet on is one curve.
 *
 * The landmarks' least-squares plane is the surface's base; its normal points toward `toward`. The centre is projected onto that plane.
 * About it, in the plane's own polar chart, the surface stands off the plane by an offset that is the periodic natural cubic through
 * the landmarks' offsets at their phases: a graph over the plane that passes through every landmark. A point is on the far side where
 * its own offset exceeds the surface's at its phase.
 *
 * It is the armscye's landmark loop as the reference conic family builds it for the fit (construction.md, Ports:
 * "The loop passes through the landmarks that define it by their published definitions"), without the reference: the fit clips the
 * trunk and the arm by that surface, and the figure cuts the arm's own skin by the same surface to find where the two meet.
 */
export namespace AutoMovieHumanLandmarkSurface {
  /**
   * The surface.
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
   */
  export function create(
    centre: HumanLandmarkSurfaceV,
    landmarks: readonly HumanLandmarkSurfaceV[],
    toward: HumanLandmarkSurfaceV,
  ): ISurface {
    return humanLandmarkSurfaceCreate(centre, landmarks, toward);
  }
}
