import type { IAutoMovieHumanFootArc } from "@automovie/interface";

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
export const HUMAN_FOOT_ARC_BODY: readonly IAutoMovieHumanFootArc.IPiece<IAutoMovieHumanFootArc.BodyJunction>[] =
  [
    { name: "dorsalLateral", from: "crest", to: "lateral" },
    { name: "lateralPlantar", from: "lateral", to: "contactLateral" },
    { name: "sole", from: "contactLateral", to: "contactMedial" },
    { name: "arch", from: "contactMedial", to: "medial" },
    { name: "dorsalMedial", from: "medial", to: "crest" },
  ];
