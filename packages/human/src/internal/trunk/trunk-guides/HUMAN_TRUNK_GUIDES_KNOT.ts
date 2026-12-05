import type { IAutoMovieHumanTrunkGuides } from "@automovie/interface";

/** Each guide's knot of the 256-control section, on the canonical left side. */
export const HUMAN_TRUNK_GUIDES_KNOT: Readonly<
  Record<IAutoMovieHumanTrunkGuides.Guide, number>
> = {
  frontMidline: 0,
  bustLine: 24,
  anteriorAxillary: 46,
  midAxillary: 70,
  posteriorAxillary: 94,
  scapular: 108,
  backMidline: 128,
};
