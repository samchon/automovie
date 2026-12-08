import type {
  IAutoMovieHumanFootBody,
  IAutoMovieHumanFootKnots,
} from "@automovie/interface";

/** Each guide's regions, front to back. */
export const HUMAN_FOOT_KNOTS_GUIDES: Readonly<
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
