import type { IAutoMovieHumanFootArc } from "@automovie/interface";

/**
 * A toe section's four pieces in ring order from the dorsal point toward the
 * lateral side: the nail side's lateral piece, the pad side's two, the nail
 * side's medial piece. The halves meet G2 at the side points, the section's
 * tightest turn.
 */
export const HUMAN_FOOT_ARC_TOE: readonly IAutoMovieHumanFootArc.IPiece<IAutoMovieHumanFootArc.ToeJunction>[] =
  [
    { name: "dorsalLateral", from: "dorsal", to: "lateral" },
    { name: "plantarLateral", from: "lateral", to: "plantar" },
    { name: "plantarMedial", from: "plantar", to: "medial" },
    { name: "dorsalMedial", from: "medial", to: "dorsal" },
  ];
