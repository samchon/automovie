import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { humanFootEdgeHandoverPrepareCorner } from "../../../internal/foot/foot-edge-handover/humanFootEdgeHandoverPrepareCorner";
import { humanFootEdgeHandoverTangent } from "../../../internal/foot/foot-edge-handover/humanFootEdgeHandoverTangent";

/**
 * The hand-over of a plantar contact edge's tangent and curvature from the
 * floor's to its neighbours', over the height of the heel's posterior corner.
 *
 * On the floor both edges are level with zero curvature, so the sole between
 * them is the flat contact plane. Behind the heel's contact the edges leave
 * the floor and run round the corner; there an edge is no longer the section's
 * lowest point, and it takes its neighbours' direction and derived curvature
 * in proportion to how far round the corner it stands: its height over the
 * corner's own height through a smoothstep, so the hand-over is C1 and spread
 * over the whole corner, not a few planes.
 */
export namespace AutoMovieHumanFootEdgeHandover {
  /**
   * Share of the derived tangent and curvature as a contact edge rises over
   * the floor.
   *
   * @param corner The heel's posterior corner's height, mm.
   * @returns The share at an edge height over the floor, in millimetres.
   */
  export function prepareCorner(corner: number): (height: number) => number {
    return humanFootEdgeHandoverPrepareCorner(corner);
  }

  /**
   * An edge's tangent, in the ring's sense: level (`[-1, 0]`) on the floor;
   * round the heel's corner it turns, by the same smoothstep, to the tangent of
   * the parabola through the edge and its two neighbours (Bessel's tangent:
   * each side's chord direction weighted by the other side's length, so the
   * nearer neighbour leads). Held level above the floor, the edge folded every
   * section above the heel's contact, a crease up the back of the heel along
   * the medial edge; the plain chord of the neighbours (Catmull-Rom) pointed
   * the edge at the far border, 75 mm off against the other edge's 22 mm, and
   * the sole's piece turned back on itself.
   *
   * @param weight The prepared share at the edge's height.
   * @param before The neighbour before the edge in the ring's sense.
   * @param edge The edge's own point.
   * @param after The neighbour after it.
   */
  export function tangent(
    weight: number,
    before: AutoMovieVector2Tuple,
    edge: AutoMovieVector2Tuple,
    after: AutoMovieVector2Tuple,
  ): AutoMovieVector2Tuple {
    return humanFootEdgeHandoverTangent(weight, before, edge, after);
  }
}
