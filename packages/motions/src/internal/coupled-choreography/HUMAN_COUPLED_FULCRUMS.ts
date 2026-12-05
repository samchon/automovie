import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanCoupled,
} from "@automovie/interface";

/**
 * The thrower's region each throw turns the thrown body over.
 */
export const HUMAN_COUPLED_FULCRUMS: Readonly<
  Record<IAutoMovieMotionHumanCoupled.Throw, AutoMovieHumanoidRegion>
> = {
  seoiNage: "upperBack",
  oGoshi: "lowerBack",
  oSotoGari: "thighOuterRight",
  singleLeg: "shoulderRight",
};
