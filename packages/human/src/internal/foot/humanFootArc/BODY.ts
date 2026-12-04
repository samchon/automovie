import type { IAutoMovieHumanFootArc } from "@automovie/interface";

export const BODY: readonly IAutoMovieHumanFootArc.IPiece<IAutoMovieHumanFootArc.BodyJunction>[] =
  [
    { name: "dorsalLateral", from: "crest", to: "lateral" },
    { name: "lateralPlantar", from: "lateral", to: "contactLateral" },
    { name: "sole", from: "contactLateral", to: "contactMedial" },
    { name: "arch", from: "contactMedial", to: "medial" },
    { name: "dorsalMedial", from: "medial", to: "crest" },
  ];
