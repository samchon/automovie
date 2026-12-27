import type { IAutoMovieHumanParts } from "@automovie/interface";

/** True where the feature has an independent drawing in each side's frame. */
export const HUMAN_FEATURES: Readonly<Record<IAutoMovieHumanParts.Feature, boolean>> = Object.freeze(
  {
    skull: false,
    face: false,
    brow: false,
    nose: false,
    nostril: true,
    globe: true,
    socket: true,
    lids: true,
    jaw: false,
    teeth: false,
    tongue: false,
    mouth: false,
    lips: false,
  },
);
