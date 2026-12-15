import type {
  IAutoMovieFootLeg,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { AutoMovieCoreHumanoidLegChains } from "../../motion/retarget/AutoMovieCoreHumanoidLegChains";

/**
 * The humanoid legs, named from the shared chain table so the ground-IK pass
 * and the retarget contact pass cannot disagree about which bones a leg is.
 */
export const DEFAULT_LEGS: readonly IAutoMovieFootLeg[] =
  AutoMovieCoreHumanoidLegChains.map(
    (chain: (readonly IAutoMoviePlantChain[])[number]): IAutoMovieFootLeg => ({
      foot: chain.effector,
      upper: chain.upper,
      lower: chain.lower,
    }),
  );
