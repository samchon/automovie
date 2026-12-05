import type { AutoMovieHumanoidRegion } from "@automovie/interface";

/**
 * Leg regions a linear kick may not target.
 */
export const LEG_REGIONS: readonly AutoMovieHumanoidRegion[] = [
  "thighFrontLeft",
  "thighFrontRight",
  "thighOuterLeft",
  "thighOuterRight",
  "thighInnerLeft",
  "thighInnerRight",
  "kneeLeft",
  "kneeRight",
  "shinLeft",
  "shinRight",
  "calfLeft",
  "calfRight",
];
