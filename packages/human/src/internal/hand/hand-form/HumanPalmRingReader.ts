import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanHandClear,
} from "@automovie/interface";

import type { AutoMovieHumanHandStar } from "../../../generation/hand/palm/AutoMovieHumanHandStar";

/** The palm reader must be the one prepared from this same hand prior. */
export type HumanPalmRingReader = (
  prior: Pick<
    IAutoMovieHumanArmPrior.IHandPrior,
    "palm" | "branch" | "ends" | "webs" | "palmSection"
  >,
  palm: Pick<AutoMovieHumanHandStar.IPalm, "span" | "point">,
  clear: readonly IAutoMovieHumanHandClear[],
) => AutoMovieVector3Tuple[][];
