import type {
  IAutoMovieFootLeg,
  IAutoMoviePlantChain,
} from "@automovie/interface";

import { AutoMovieEngineHumanoidLegChains } from "../../motion/AutoMovieEngineHumanoidLegChains";

/**
 * The humanoid legs, named from the shared chain table so the ground-IK pass
 * and the retarget contact pass cannot disagree about which bones a leg is.
 */
export const DEFAULT_LEGS: readonly IAutoMovieFootLeg[] =
  AutoMovieEngineHumanoidLegChains.map(
    (chain: (readonly IAutoMoviePlantChain[])[number]): IAutoMovieFootLeg => ({
      foot: chain.effector,
      upper: chain.upper,
      lower: chain.lower,
    }),
  );
