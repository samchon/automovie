import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeBoxingGlove } from "../../gym/AutoMovieArchetypeBoxingGlove";
import { BOXING_GLOVE_IBA_SOURCE } from "./BOXING_GLOVE_IBA_SOURCE";

/** The band of each boxing glove dimension but its mass. */
export const BOXING_GLOVE_BANDS: Readonly<
  Record<Exclude<AutoMovieArchetypeBoxingGlove.Dimension, "mass">, IAutoMovieArchetypeBand>
> = {
  length: AutoMovieArchetypeBand.metres(
    0.2,
    0.2,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: the glove 20 cm long`,
  ),
  height: AutoMovieArchetypeBand.metres(
    0.14,
    0.16,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: 14 to 16 cm`,
  ),
  width: AutoMovieArchetypeBand.metres(
    0.125,
    0.135,
    "Iron Body Fitness 12 oz training glove, 12.5 cm high and 13.5 cm deep, as a search result gives the retailer's listing; not read",
    true,
  ),
  cuff: AutoMovieArchetypeBand.metres(
    0.08,
    0.1,
    `${BOXING_GLOVE_IBA_SOURCE}, Appendix 11: the cuff 8 to 10 cm`,
  ),
};
