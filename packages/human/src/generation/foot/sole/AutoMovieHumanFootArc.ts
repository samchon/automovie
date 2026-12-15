import type {
  AutoMovieVector2Tuple,
  IAutoMovieHumanFootArc,
} from "@automovie/interface";

import { HUMAN_FOOT_ARC_BODY } from "../../../internal/foot/foot-arc/HUMAN_FOOT_ARC_BODY";
import { HUMAN_FOOT_ARC_TOE } from "../../../internal/foot/foot-arc/HUMAN_FOOT_ARC_TOE";
import { humanFootArcPieces } from "../../../internal/foot/foot-arc/humanFootArcPieces";
import { humanFootArcQuintic } from "../../../internal/foot/foot-arc/humanFootArcQuintic";

/**
 * The foot's section arcs between junctions (the junctions' curvature channel
 * is `AutoMovieHumanFootJunction`).
 *
 * A junction's jet (place, unit tangent in the sense the ring runs, curvature
 * toward the inside) is owned by the guide that stands there; every arc on
 * either side copies it through the shared joining rule
 * (`AutoMovieHumanSeam.adopt`: `q_v = lambda T`, `q_vv = lambda^2 kappa N`),
 * so neighbouring arcs meet G2. An arc is the quintic Hermite of its two ends'
 * copied jets.
 */
export namespace AutoMovieHumanFootArc {
  /**
   * The body section's five pieces in ring order, each the quintic of its two
   * junctions' jets:
   *
   * - dorsalLateral: from the instep's crest over the dorsum's lateral slope to
   *   the lateral border, the side profile of the foot's lateral half;
   * - lateralPlantar: from the lateral border round the border onto the floor at
   *   the contact's lateral edge (behind the heel, onto the narrow posterior
   *   sector's lateral edge);
   * - sole: the contact between its lateral and medial edges; on the floor both
   *   edges are level with zero curvature, so the piece is the flat contact
   *   plane, and behind the heel's contact the edges' tangent and curvature are
   *   handed over by `AutoMovieHumanFootEdgeHandover`;
   * - arch: from the contact's medial edge on the floor up under the navicular
   *   region to the medial border; its clearance follows from where the medial
   *   edge stands across the sole and how high the border runs;
   * - dorsalMedial: from the medial border over the dorsum's medial slope (the
   *   first ray's dorsum and the arch's flank) to the crest.
   */
  export const BODY = HUMAN_FOOT_ARC_BODY;

  /**
   * A toe section's four pieces in ring order from the dorsal point toward the
   * lateral side: the nail side's lateral piece, the pad side's two, the nail
   * side's medial piece. The halves meet G2 at the side points, the section's
   * tightest turn.
   */
  export const TOE = HUMAN_FOOT_ARC_TOE;

  /**
   * A section's pieces from its junctions' jets.
   *
   * @param pieces The pieces in ring order.
   * @param jets Each junction's jet.
   * @param count Points of each piece less one.
   * @returns Each piece's points, in the pieces' order.
   */
  export function pieces<Junction extends string>(
    pieces: readonly IAutoMovieHumanFootArc.IPiece<Junction>[],
    jets: Readonly<Record<Junction, IAutoMovieHumanFootArc.IJet>>,
    count: number,
  ): AutoMovieVector2Tuple[][] {
    return humanFootArcPieces<Junction>(pieces, jets, count);
  }

  /**
   * The arc between two jets, `count + 1` points: the quintic Hermite of
   * their places, their tangents times the arc's speed and their curvature
   * vectors times its square. The speed is the quarter ellipse's arc on the
   * ends' extents along their tangents, `pi / 4 (a + b)`.
   */
  export function quintic(
    j0: IAutoMovieHumanFootArc.IJet,
    j1: IAutoMovieHumanFootArc.IJet,
    count: number,
  ): AutoMovieVector2Tuple[] {
    return humanFootArcQuintic(j0, j1, count);
  }
}
