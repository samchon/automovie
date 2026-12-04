import type { IAutoMovieHumanFootBody, IAutoMovieHumanFootKnots } from "@automovie/interface";

export const GUIDES: Readonly<
  Record<
    keyof IAutoMovieHumanFootBody.IGuides,
    readonly IAutoMovieHumanFootKnots.Region[]
  >
> = {
  crest: ["crestForefoot", "crestAnkle"],
  lateral: ["lateralForefoot", "lateralHeel", "lateralColumn"],
  contactLateral: [
    "contactLateralBall",
    "contactLateralMidfoot",
    "contactLateralHeel",
    "heelCornerLateral",
    "achillesLateral",
  ],
  contactMedial: [
    "contactMedialBall",
    "contactMedialMidfoot",
    "contactMedialHeel",
    "heelCornerMedial",
    "achillesMedial",
  ],
  medial: ["medialForefoot", "medialNavicular", "medialColumn"],
};
