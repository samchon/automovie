import type { IAutoMovieHumanFootArc } from "@automovie/interface";

export const TOE: readonly IAutoMovieHumanFootArc.IPiece<IAutoMovieHumanFootArc.ToeJunction>[] =
  [
    { name: "dorsalLateral", from: "dorsal", to: "lateral" },
    { name: "plantarLateral", from: "lateral", to: "plantar" },
    { name: "plantarMedial", from: "plantar", to: "medial" },
    { name: "dorsalMedial", from: "medial", to: "dorsal" },
  ];
